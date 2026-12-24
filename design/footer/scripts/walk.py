"""Walk cycle made by jointing the legs of alex-1-mira.png: public/footer/alex-walk.webp."""
import math
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

FRAMES = 12
PAD, W, H = 110, 312 + 220, 1060
src = Image.open("design/footer/alex-1-mira.png").convert("RGBA")


def cut(points, discs=()):
    """A piece of the drawing: a polygon plus round ends at the joints."""
    m = Image.new("L", src.size, 0)
    d = ImageDraw.Draw(m)
    d.polygon(points, fill=255)
    for x, y, r in discs:
        d.ellipse((x - r, y - r, x + r, y + r), fill=255)
    out = Image.new("RGBA", src.size, (0, 0, 0, 0))
    out.paste(src, (0, 0), Image.composite(src.getchannel("A"), Image.new("L", src.size, 0), m.filter(ImageFilter.GaussianBlur(0.8))))
    return out


# Each leg: pieces, joints as drawn (hip, knee, ankle)
FAR = dict(
    thigh=cut([(163, 506), (222, 500), (240, 560), (262, 735), (170, 735), (150, 660), (140, 600)], [(212, 728, 40)]),
    shin=cut([(168, 728), (262, 728), (240, 860), (206, 890), (199, 903), (146, 903), (140, 860), (160, 790)], [(212, 728, 40)]),
    hip=(196, 530), knee=(212, 728), ankle=(176, 893),
)
NEAR = dict(
    thigh=cut([(42, 508), (155, 508), (160, 560), (144, 612), (126, 745), (45, 745)], [(88, 742, 38)]),
    shin=cut([(44, 742), (124, 742), (125, 925), (50, 925)], [(88, 742, 38)]),
    hip=(98, 530), knee=(88, 742), ankle=(90, 915),
)
FOOT = cut([(131, 957), (131, 925), (150, 893), (200, 893), (290, 940), (290, 1000), (200, 1000), (150, 976)])
FOOT_ANKLE, FOOT_TILT = (176, 897), -15  # drawn pointing 15 degrees down
SOLE = [(140, 948), (175, 965), (258, 985)]
PELVIS = cut([(62, 490), (212, 490), (206, 540), (160, 585), (90, 560)])
TORSO = cut([(0, 0), (312, 0), (312, 470), (228, 484), (180, 505), (120, 506), (38, 499), (0, 470)])


def angle(a, b):
    return math.degrees(math.atan2(b[0] - a[0], b[1] - a[1]))


def place(canvas, piece, joint, target, turn):
    """Turn a piece around its joint (positive swings the lower end to the right)."""
    t = math.radians(turn)
    c, s = math.cos(t), math.sin(t)
    tx, ty = target
    jx, jy = joint
    # inverse map: output -> source
    coef = (c, -s, jx - c * tx + s * ty, s, c, jy - s * tx - c * ty)
    canvas.alpha_composite(piece.transform(canvas.size, Image.AFFINE, coef, Image.BICUBIC))


def turned(p, joint, target, turn):
    t = math.radians(turn)
    dx, dy = p[0] - joint[0], p[1] - joint[1]
    return target[0] + dx * math.cos(t) + dy * math.sin(t), target[1] - dx * math.sin(t) + dy * math.cos(t)


def leg(L, hip, phase):
    """Thigh and knee through one stride. phase 0: heel strike; half: toe off."""
    thigh = 3 + 23 * math.cos(phase)
    swing = max(0.0, -math.sin(phase - 0.12 * math.pi))
    knee = 5 + 50 * swing**1.3 + 7 * max(0, math.sin(phase * 2)) * (phase < math.pi / 2)
    shin = thigh - knee
    p = (phase / (2 * math.pi)) % 1
    if p < 0.1:
        foot = 14 * (1 - p / 0.1)
    elif p < 0.36:
        foot = 0
    elif p < 0.56:
        foot = -34 * (p - 0.36) / 0.2
    elif p < 0.86:
        foot = -34 + 48 * (p - 0.56) / 0.3
    else:
        foot = 14
    kt = thigh - angle(L["hip"], L["knee"])
    k = turned(L["knee"], L["hip"], hip, kt)
    st = shin - angle(L["knee"], L["ankle"])
    a = turned(L["ankle"], L["knee"], k, st)
    ft = foot - FOOT_TILT
    low = max(turned(q, FOOT_ANKLE, a, ft)[1] for q in SOLE)
    return kt, k, st, a, ft, low


def draw_leg(c, L, hip, pose):
    kt, k, st, a, ft, _ = pose
    place(c, FOOT, FOOT_ANKLE, a, ft)
    place(c, L["shin"], L["knee"], k, st)
    place(c, L["thigh"], L["hip"], hip, kt)


frames = []
for i in range(FRAMES):
    ph = 2 * math.pi * i / FRAMES
    near_hip, far_hip = (PAD + 104, 530), (PAD + 172, 530)
    near, far = leg(NEAR, near_hip, ph), leg(FAR, far_hip, (ph + math.pi) % (2 * math.pi))
    # The lowest sole stands on the ground: that alone makes the body rise and fall
    lift = 1040 - max(near[5], far[5])
    c = Image.new("RGBA", (W, H + 60), (0, 0, 0, 0))
    f = Image.new("RGBA", c.size, (0, 0, 0, 0))
    draw_leg(f, FAR, far_hip, far)
    al = f.getchannel("A")
    f = ImageEnhance.Brightness(f).enhance(0.8)
    f.putalpha(al)
    c.alpha_composite(f)
    c.alpha_composite(PELVIS, (PAD, 0))
    draw_leg(c, NEAR, near_hip, near)
    place(c, TORSO, (130, 500), (PAD + 133, 501), -1.5)
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    out.alpha_composite(c.transform(c.size, Image.AFFINE, (1, 0, 0, 0, 1, -lift), Image.BICUBIC).crop((0, 0, W, H)))
    frames.append(out.resize((W * 400 // H, 400), Image.LANCZOS))

w, h = frames[0].size
sheet = Image.new("RGBA", (w * FRAMES, h), (0, 0, 0, 0))
for i, f in enumerate(frames):
    sheet.paste(f, (i * w, 0))
sheet.save("public/footer/alex-walk.webp", quality=84, method=6)
print(w, h, sheet.size)
