"""Gọi Tripo Studio MCP (tài khoản cá nhân, trừ credit gói Pro) mà không cần connector của claude.ai.
Chạy trên máy có trình duyệt:  pip install "mcp>=2.3,<3"

  python3 tripo_studio.py ds                       liệt kê công cụ và tham số
  python3 tripo_studio.py goi <công_cụ> '<json>'   gọi một công cụ; --ra <thư mục> để tải tệp kết quả về

Trong JSON, giá trị "@đường/dẫn.png" được tải lên Tripo rồi thay bằng object_key.
Lần đầu trình duyệt mở trang đăng nhập Tripo (OAuth). Không nhập mật khẩu vào script này.
Thẻ đăng nhập lưu ở ~/.tripo-studio-mcp.json, ngoài repo."""
import argparse, asyncio, json, mimetypes, os, re, sys, time, uuid, webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import httpx2
from mcp import ClientSession
from mcp.client.auth import OAuthClientProvider
from mcp.client.streamable_http import create_mcp_http_client, streamable_http_client
from mcp.shared.auth import AuthorizationCodeResult, OAuthClientInformationFull, OAuthClientMetadata, OAuthToken

URL = os.environ.get("TRIPO_MCP_URL", "https://msapi.tripo3d.ai/mcp")
CONG = 8765
VE = f"http://localhost:{CONG}/callback"
KHO = Path.home() / ".tripo-studio-mcp.json"
QUYEN = "asset:read asset:download asset:upload asset:create asset:edit task:read task:cancel offline_access"
CAM = re.compile(r"buy|purchase|upgrade|subscri|recharge|top_?up|payment|billing", re.I)


class Kho:
    def doc(self):
        return json.loads(KHO.read_text()) if KHO.exists() else {}

    def ghi(self, **moi):
        d = self.doc() | moi
        fd = os.open(KHO, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w") as f:
            json.dump(d, f)

    async def get_tokens(self):
        d = self.doc()
        return OAuthToken(**d["the"]) if "the" in d else None

    async def set_tokens(self, t):
        self.ghi(the=t.model_dump(mode="json", exclude_none=True), het=time.time() + (t.expires_in or 3600))

    async def get_client_info(self):
        d = self.doc()
        return OAuthClientInformationFull(**d["khach"]) if "khach" in d else None

    async def set_client_info(self, c):
        self.ghi(khach=c.model_dump(mode="json", exclude_none=True))


async def mo_trang(url):
    print("Mở trang này để đăng nhập Tripo:\n" + url, flush=True)
    webbrowser.open(url)


async def cho_ve():
    nhan = {}

    class Xu(BaseHTTPRequestHandler):
        def do_GET(self):
            q = {k: v[0] for k, v in parse_qs(urlparse(self.path).query).items()}
            if "code" in q or "error" in q:
                nhan.update(q)
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            self.wfile.write("Xong. Quay lại cửa sổ dòng lệnh.".encode())

        def log_message(self, *a):
            pass

    def nghe():
        with HTTPServer(("127.0.0.1", CONG), Xu) as s:
            s.timeout = 1
            het = time.time() + 300
            while not nhan and time.time() < het:
                s.handle_request()

    await asyncio.to_thread(nghe)
    if "code" not in nhan:
        sys.exit("Đăng nhập không thành: " + nhan.get("error", "quá 5 phút"))
    return AuthorizationCodeResult(code=nhan["code"], state=nhan.get("state"), iss=nhan.get("iss"))


def moi_gia_tri(x, khoa):
    """Mọi giá trị mang tên `khoa` ở bất kỳ độ sâu nào."""
    if isinstance(x, dict):
        for k, v in x.items():
            if k == khoa:
                yield v
            yield from moi_gia_tri(v, khoa)
    elif isinstance(x, list):
        for v in x:
            yield from moi_gia_tri(v, khoa)


def du_lieu(kq):
    if kq.structured_content is not None:
        d = kq.structured_content
    else:
        chu = [c.text for c in kq.content if c.type == "text"]
        try:
            d = json.loads(chu[0]) if len(chu) == 1 else chu
        except ValueError:
            d = chu
    if kq.is_error:
        sys.exit("Tripo báo lỗi: " + json.dumps(d, ensure_ascii=False))
    return d


async def tai_len(s, duong):
    p = Path(duong).expanduser()
    than = p.read_bytes()
    kieu = mimetypes.guess_type(p.name)[0]
    if kieu and kieu.startswith("image/"):
        cong_cu, doi = "tripo_create_image_upload_grant", {"content_type": kieu, "size_bytes": len(than)}
    else:
        cong_cu, doi = "tripo_create_model_upload_grant", {"format": p.suffix[1:].lower(), "size_bytes": len(than)}
        kieu = "application/octet-stream"
    d = du_lieu(await s.call_tool(cong_cu, doi))
    url = next(moi_gia_tri(d, "upload_url"), None)
    khoa = next(moi_gia_tri(d, "object_key"), None)
    if not url or not khoa:
        sys.exit("Không đọc được giấy phép tải lên: " + json.dumps(d, ensure_ascii=False))
    dau = {"Content-Type": kieu} | next(moi_gia_tri(d, "required_headers"), {})
    async with httpx2.AsyncClient(timeout=300) as h:
        (await h.put(url, content=than, headers=dau)).raise_for_status()
    return khoa


async def thay_tep(s, x):
    if isinstance(x, str) and x.startswith("@"):
        return await tai_len(s, x[1:])
    if isinstance(x, dict):
        return {k: await thay_tep(s, v) for k, v in x.items()}
    if isinstance(x, list):
        return [await thay_tep(s, v) for v in x]
    return x


async def tai_ve(d, thu_muc):
    """Link tải có hạn, nên lưu ngay. Không gửi thẻ đăng nhập sang máy chủ tệp."""
    for url in dict.fromkeys(moi_gia_tri(d, "download_url")):
        if not isinstance(url, str):
            continue
        ten = Path(urlparse(url).path).name or "tep"
        ra = Path(thu_muc) / ten
        ra.parent.mkdir(parents=True, exist_ok=True)
        async with httpx2.AsyncClient(timeout=600, follow_redirects=True) as h:
            r = await h.get(url)
            r.raise_for_status()
        ra.write_bytes(r.content)
        print("Đã lưu", ra, len(r.content), "byte")


async def moi_cong_cu(s):
    trang = await s.list_tools()
    ds = list(trang.tools)
    while trang.next_cursor:
        trang = await s.list_tools(params={"cursor": trang.next_cursor})
        ds += trang.tools
    return {t.name: t for t in ds}


async def chay(a):
    kho = Kho()

    class DangNhap(OAuthClientProvider):
        async def _initialize(self):
            await super()._initialize()
            if self.context.current_tokens:
                self.context.token_expiry_time = kho.doc().get("het")

    the = DangNhap(
        server_url=URL,
        client_metadata=OAuthClientMetadata(
            client_name="Ky Nguyen Ba Chu - script ve asset", redirect_uris=[VE], scope=QUYEN,
            grant_types=["authorization_code", "refresh_token"], response_types=["code"],
            token_endpoint_auth_method="none",
        ),
        storage=kho, redirect_handler=mo_trang, callback_handler=cho_ve,
    )
    async with create_mcp_http_client(auth=the) as h, streamable_http_client(URL, http_client=h) as (doc, ghi, *_):
        async with ClientSession(doc, ghi) as s:
            await s.initialize()
            cc = await moi_cong_cu(s)
            if a.viec == "ds":
                for t in cc.values():
                    print(f"\n## {t.name}\n{t.description or ''}\n{json.dumps(t.input_schema, ensure_ascii=False)}")
                return
            t = cc.get(a.cong_cu) or sys.exit("Không có công cụ này. Xem lệnh `ds`.")
            if CAM.search(t.name):
                sys.exit("Script không mua credit hay đổi gói.")
            doi = json.loads(a.json)
            chi_doc = bool(t.annotations and t.annotations.read_only_hint)
            if "idempotency_key" in t.input_schema.get("properties", {}) and "idempotency_key" not in doi:
                doi["idempotency_key"] = str(uuid.uuid4())
            if not chi_doc:
                # Mỗi lệnh ghi có thể trừ credit: hỏi trước, từng lệnh một.
                print(f"{t.name} có thể trừ credit.\n{json.dumps(doi, ensure_ascii=False, indent=1)}")
                if input("Gửi? (c/K) ").strip().lower() != "c":
                    sys.exit("Đã huỷ.")
            d = du_lieu(await s.call_tool(t.name, await thay_tep(s, doi)))
            print(json.dumps(d, ensure_ascii=False, indent=1))
            if a.ra:
                await tai_ve(d, a.ra)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    con = p.add_subparsers(dest="viec", required=True)
    con.add_parser("ds")
    g = con.add_parser("goi")
    g.add_argument("cong_cu")
    g.add_argument("json", nargs="?", default="{}")
    g.add_argument("--ra")
    try:
        asyncio.run(chay(p.parse_args()))
    except BaseExceptionGroup as e:
        # sys.exit bên trong phiên MCP bị gói trong nhóm lỗi: bóc ra để chỉ hiện một dòng.
        while isinstance(e, BaseExceptionGroup):
            e = e.exceptions[0]
        raise e from None


if __name__ == "__main__":
    main()
