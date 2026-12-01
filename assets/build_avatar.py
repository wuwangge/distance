import math
import struct
import zlib

WIDTH = HEIGHT = 144
CENTER = (71.5, 71.5)
BG = (230, 241, 251, 255)
BLUE = (55, 138, 221, 255)
DEEP_BLUE = (24, 95, 165, 255)
RED = (226, 75, 74, 255)
WHITE = (255, 255, 255, 255)
DARK_RED = (163, 45, 45, 255)


def chunk(tag, data):
    body = tag + data
    return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)


def distance_to_segment(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    length_sq = dx * dx + dy * dy
    if length_sq == 0:
        return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / length_sq))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def build():
    pixels = bytearray()
    destination = (110.0, 46.0)
    for y in range(HEIGHT):
        pixels.append(0)
        for x in range(WIDTH):
            color = BG
            radius = math.hypot(x - CENTER[0], y - CENTER[1])
            rings = [(30.0, BLUE), (51.0, DEEP_BLUE), (68.0, RED)]
            for ring_radius, ring_color in rings:
                if abs(radius - ring_radius) <= 1.8:
                    color = ring_color
            if distance_to_segment(x, y, CENTER[0], CENTER[1], destination[0], destination[1]) <= 1.0:
                if int(radius / 6) % 2 == 0:
                    color = DARK_RED
            distance_dest = math.hypot(x - destination[0], y - destination[1])
            if distance_dest <= 8.0:
                color = WHITE
            if distance_dest <= 5.5:
                color = RED
            distance_center = math.hypot(x - CENTER[0], y - CENTER[1])
            if distance_center <= 10.0:
                color = DEEP_BLUE
            if distance_center <= 7.0:
                color = RED
            pixels.extend(color)

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", WIDTH, HEIGHT, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(pixels)))
    png += chunk(b"IEND", b"")
    path = r"E:\workbuddydata\distance-circle-map\assets\avatar-144.png"
    with open(path, "wb") as handle:
        handle.write(png)
    print(path, len(png))


build()
