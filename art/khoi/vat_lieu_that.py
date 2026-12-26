"""Chất liệu cho người thật: da người, vải dệt, da thuộc, tóc. Vân bám theo thuộc tính 'nghi' (toạ độ lúc đứng nghỉ) nên không trôi khi đổi dáng.
Thuộc tính 'mep' = 1 + khoảng cách tới mép vải, 'bang' = 1 + khoảng cách tới giữa băng trang trí; bằng 0 là không có."""
import bpy
from hinh_khoi import hx
class _Cay:
    def __init__(s, ten): s.m = bpy.data.materials.new(ten); s.m.use_nodes = True; s.t = s.m.node_tree; s.b = s.t.nodes['Principled BSDF']; s.nghi = s.tt('nghi', 1)
    def nut(s, loai, vao=(), **k):
        n = s.t.nodes.new('ShaderNode' + loai); [setattr(n, a, b) for a, b in k.items()]
        for i, x in (vao.items() if isinstance(vao, dict) else enumerate(vao)): s.noi(x, n.inputs[i])
        return n
    def noi(s, x, o):
        if hasattr(x, 'links'): s.t.links.new(x, o)
        elif x is not None: o.default_value = x
    def tt(s, ten, ra=0): return s.nut('Attribute', attribute_name=ten).outputs[ra]
    def toan(s, ph, a, b=None, c=None): return s.nut('Math', [a, b, c], operation=ph).outputs[0]
    def noise(s, co, sau=4, nham=.55): return s.nut('TexNoise', {'Vector': s.nghi, 'Scale': co, 'Detail': sau, 'Roughness': nham}).outputs[0]
    def doi(s, x, a, b, c, d): return s.nut('MapRange', [x, a, b, c, d]).outputs[0]
    def tron(s, w, a, b, kieu='MIX'): n = s.nut('Mix', data_type='RGBA', blend_type=kieu); [s.noi(x, n.inputs[i]) for i, x in ((0, w), (6, a), (7, b))]; return n.outputs[2]
    def nhan(s, mau, x): return s.tron(1., mau, x, 'MULTIPLY')
    def go(s, x, manh, sau, truoc=None): return s.nut('Bump', {'Strength': manh, 'Distance': sau, 'Height': x, 'Normal': truoc}).outputs[0]
    def dat(s, **k): [s.noi(x, s.b.inputs[a.replace('_', ' ')]) for a, x in k.items()]; return s.m
rgba = lambda h: (*hx(h), 1.)
def da_nguoi():
    s = _Cay('da_nguoi'); lo = s.nut('TexVoronoi', {'Vector': s.nghi, 'Scale': 900.}).outputs[0]; v = s.noise(420., 3); lon = s.noise(38., 4); mau = s.nhan(s.tt('Col'), s.doi(lon, .3, .7, .88, 1.10)); dom = s.doi(s.noise(230., 2), .62, .72, 0., .22); mau = s.tron(dom, mau, s.nhan(mau, (.62, .42, .36, 1.)))
    return s.dat(Base_Color=mau, Roughness=s.toan('ADD', s.doi(lon, .3, .7, .36, .50), s.doi(v, .3, .7, -.05, .05)), Normal=s.go(v, .16, .0009, s.go(lo, .20, .0006)), Subsurface_Weight=.55, Subsurface_Radius=(1., .36, .18), Subsurface_Scale=.011, Specular_IOR_Level=.5, Coat_Weight=.04, Coat_Roughness=.35)
def vai(ten='vai_min', soi=.0042, bong=.86, muot=.35, vang='#d99a3a', vien2='#8e4a1c', nen_bang='#efe0c2', rong=.0115):
    s = _Cay(ten); x, y, z = (s.nut('SeparateXYZ', [s.nghi]).outputs[i] for i in range(3)); u = s.toan('ADD', x, s.toan('MULTIPLY', y, .8)); f = 6.2832 / soi; a, b = s.toan('SINE', s.toan('MULTIPLY', u, f)), s.toan('SINE', s.toan('MULTIPLY', z, f)); det = s.toan('MULTIPLY', a, b); lon, vua = s.noise(14., 4), s.noise(160., 3); mau = s.tt('Col'); mep, bang = s.tt('mep', 2), s.tt('bang', 2)
    trong = lambda k, r: s.toan('MULTIPLY', s.toan('GREATER_THAN', k, .5), s.doi(k, 1 + r - .0006, 1 + r + .0006, 1., 0.)); soc = lambda t, bc: s.doi(s.toan('SINE', s.toan('MULTIPLY', t, 6.2832 / bc)), -.25, .25, 0., 1.)
    # Băng trang trí: nền kem, hoa văn vạch vàng; mép: vang thêu chéo và đường chỉ khâu
    mau = s.tron(trong(bang, .021), mau, rgba(nen_bang)); mau = s.tron(s.toan('MULTIPLY', trong(bang, .012), soc(s.toan('ADD', z, s.toan('MULTIPLY', bang, .8)), .024)), mau, rgba(vang)); mau = s.tron(s.toan('MULTIPLY', trong(bang, .023), s.toan('SUBTRACT', 1., trong(bang, .0195))), mau, rgba(vien2))
    cheo = s.toan('ADD', s.toan('ADD', u, z), s.toan('MULTIPLY', mep, 1.4)); vi = trong(mep, rong); mau = s.tron(vi, mau, s.tron(soc(cheo, .013), rgba(vang), rgba(vien2))); chi = s.toan('MULTIPLY', s.toan('MULTIPLY', trong(mep, rong + .0042), s.toan('SUBTRACT', 1., trong(mep, rong + .0024))), soc(s.toan('ADD', u, z), .008)); mau = s.tron(chi, mau, rgba('#f4e8cc'))
    mau = s.nhan(mau, s.doi(det, -1., 1., .80, 1.10)); mau = s.nhan(mau, s.doi(lon, .3, .7, .84, 1.10)); mau = s.nhan(mau, s.doi(vua, .3, .7, .92, 1.06)); cao = s.toan('ADD', s.toan('ADD', s.toan('MULTIPLY', det, .5), s.toan('MULTIPLY', vi, 1.6)), chi)
    return s.dat(Base_Color=mau, Roughness=s.doi(vua, .3, .7, bong - .08, min(1., bong + .08)), Normal=s.go(cao, .55, .0010, s.go(lon, .25, .006)), Sheen_Weight=muot, Sheen_Roughness=.45, Specular_IOR_Level=.3)
def da_thuoc(ten='da_tron', go=.8):
    s = _Cay(ten); hat = s.nut('TexVoronoi', {'Vector': s.nghi, 'Scale': 260.}, feature='DISTANCE_TO_EDGE').outputs[0]; hat = s.doi(hat, 0., .16, 0., 1.); lon, vua, xuoc = s.noise(16., 5), s.noise(85., 4), s.noise(330., 2); mau = s.nhan(s.tt('Col'), s.doi(lon, .3, .7, .55, 1.30)); mau = s.nhan(mau, s.doi(vua, .3, .7, .84, 1.12)); mau = s.nhan(mau, s.doi(hat, 0., 1., .74, 1.04)); mep = s.tt('mep', 2)
    mon = s.toan('MULTIPLY', s.toan('GREATER_THAN', mep, .5), s.doi(mep, 1., 1.006, .75, 0.)); g = s.doi(s.nut('NewGeometry').outputs['Pointiness'], .505, .56, 0., go); mau = s.tron(s.toan('MAXIMUM', mon, s.toan('MULTIPLY', g, s.doi(vua, .35, .6, .2, 1.))), mau, rgba('#c89a6a')); u = s.nut('SeparateXYZ', [s.nghi]); u = s.toan('ADD', s.toan('ADD', u.outputs[0], s.toan('MULTIPLY', u.outputs[1], .8)), u.outputs[2])
    k = lambda r: s.toan('MULTIPLY', s.toan('GREATER_THAN', mep, .5), s.doi(mep, 1 + r - .0004, 1 + r + .0004, 1., 0.)); chi = s.toan('MULTIPLY', s.toan('MULTIPLY', k(.0098), s.toan('SUBTRACT', 1., k(.0078))), s.doi(s.toan('SINE', s.toan('MULTIPLY', u, 6.2832 / .011)), -.4, -.1, 0., 1.)); mau = s.tron(chi, mau, rgba('#e8d3a6')); cao = s.toan('ADD', s.toan('MULTIPLY', hat, .5), s.toan('ADD', s.toan('MULTIPLY', chi, 1.5), s.toan('MULTIPLY', xuoc, .4)))
    return s.dat(Base_Color=mau, Roughness=s.toan('ADD', s.doi(vua, .3, .7, .40, .62), s.toan('MULTIPLY', mon, .2)), Normal=s.go(cao, .45, .0012, s.go(lon, .35, .008)), Specular_IOR_Level=.5, Coat_Weight=.06, Coat_Roughness=.35)
def toc(ten='toc', nham=.30, bong=.05):
    m = bpy.data.materials.new(ten); m.use_nodes = True; t = m.node_tree; h = t.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'; h.inputs['Roughness'].default_value = nham; h.inputs['Radial Roughness'].default_value = .45; h.inputs['Coat'].default_value = bong; h.inputs['Random Roughness'].default_value = .2; c = t.nodes.new('ShaderNodeAttribute'); c.attribute_name = 'Col'; t.links.new(c.outputs[0], h.inputs['Color']); t.links.new(h.outputs[0], t.nodes['Material Output'].inputs[0]); return m
def nap(td, tn):
    """Thay chất liệu kiểu nặn bằng chất liệu thật. Gọi sau khi xoá cảnh."""
    td.VL.update(da_nguoi=da_nguoi(), vai_min=vai(), lua=vai('lua', .0026, .62, .5), da_tron=da_thuoc()); td.VL['soi'] = toc('soi', .42, .02); tn.VL['toc'] = toc()
def gan(o, nghi=None, mep=None, bang=None):
    """Gắn thuộc tính cho chất liệu."""
    import numpy as np
    if nghi is not None: o.data.attributes.new('nghi', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.asarray(nghi, 'f4').ravel())
    for t, x in (('mep', mep), ('bang', bang)):
        if x is not None: o.data.attributes.new(t, 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(x, 'f4'))
