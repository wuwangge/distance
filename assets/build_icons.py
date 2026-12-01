import struct
import zlib


def chunk(tag, data):
    body = tag + data
    return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)


def make_dot(path, rgba):
    width = height = 32
    raw = bytearray()
    for y in range(height):
        raw.append(0)
        for x in range(width):
            dx, dy = x - 15.5, y - 15.5
            radius_sq = dx * dx + dy * dy
            if radius_sq <= 13 * 13:
                pixel = rgba
            elif radius_sq <= 15 * 15:
                pixel = (255, 255, 255, 255)
            else:
                pixel = (0, 0, 0, 0)
            raw.extend(pixel)
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw)))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as handle:
        handle.write(png)


base = r"E:\workbuddydata\distance-circle-map\assets"
make_dot(base + r"\center.png", (24, 95, 165, 255))
make_dot(base + r"\target.png", (226, 75, 74, 255))
print("icons generated")
