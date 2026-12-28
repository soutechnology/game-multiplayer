"use client";

import { Alert, Button, Paper, PasswordInput, Stack, Text, TextInput, Title } from "@mantine/core";
import { useActionState, useState } from "react";
import { login } from "../../lib/actions.ts";

export function LoginForm({ passwordOnly }: { passwordOnly: boolean }) {
  const [error, submit, pending] = useActionState(login, null);
  // Đăng nhập trật thì tên vẫn còn đó, không phải gõ lại.
  const [name, setName] = useState("");
  return (
    <Paper component="form" action={submit} shadow="lg" p="xl" w="100%" maw={360}>
      <Stack gap="md">
        <div><Title order={1}>Kỷ Nguyên Bá Chủ</Title><Text c="dimmed">Đăng nhập trang quản trị</Text></div>
        {!passwordOnly && <TextInput label="Tên quản trị viên" name="name" autoComplete="username" autoCapitalize="none" required maxLength={40} autoFocus value={name} onChange={(e) => setName(e.target.value)} />}
        <PasswordInput label="Mật khẩu" name="password" autoComplete="current-password" required maxLength={200} autoFocus={passwordOnly} />
        {!passwordOnly && <TextInput label="Mã 6 số trong ứng dụng xác thực" name="code" className="code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9 ]{6,7}" maxLength={7} />}
        {error && <Alert color="red" py={8} role="alert">{error}</Alert>}
        <Button type="submit" fullWidth loading={pending}>Đăng nhập</Button>
      </Stack>
    </Paper>
  );
}
