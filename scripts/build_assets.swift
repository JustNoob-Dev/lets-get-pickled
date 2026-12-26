#!/usr/bin/env swift
// Reproducible Asset Pipeline for Let's Get Pickled
// Reads ONLY from assets/raw/ (never modifies it) and writes clean, foot-aligned
// character atlases + JSON metadata + court assets to assets/processed/.

import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

let fm = FileManager.default
let repoRoot = URL(fileURLWithPath: fm.currentDirectoryPath)
let rawDir = repoRoot.appendingPathComponent("assets/raw")
let outCharDir = repoRoot.appendingPathComponent("assets/processed/characters")
let outCourtDir = repoRoot.appendingPathComponent("assets/processed/courts")
try? fm.createDirectory(at: outCharDir, withIntermediateDirectories: true)
try? fm.createDirectory(at: outCourtDir, withIntermediateDirectories: true)

let cs = CGColorSpaceCreateDeviceRGB()

func loadRGBA(_ path: String) -> (w: Int, h: Int, data: [UInt8])? {
    guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil),
          let img = CGImageSourceCreateImageAtIndex(src, 0, nil) else { return nil }
    let w = img.width, h = img.height
    var data = [UInt8](repeating: 0, count: w * h * 4)
    guard let ctx = CGContext(data: &data, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
    ctx.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
    return (w, h, data)
}

// Color-distance magenta chroma key + soft alpha ramp + neighbor-color despill
func keyMagenta(_ data: inout [UInt8], w: Int, h: Int) {
    let n = w * h
    for i in 0..<n {
        let o = i * 4
        let r = Double(data[o]), g = Double(data[o+1]), b = Double(data[o+2])
        let dist = sqrt((r - 255)*(r - 255) + g*g + (b - 255)*(b - 255))
        if dist < 92 {
            data[o] = 0; data[o+1] = 0; data[o+2] = 0; data[o+3] = 0
        } else if dist < 142 {
            let alpha = (dist - 92) / 50.0
            let nr = min(r, max(g, (r + g) * 0.45))
            let nb = min(b, max(g, (b + g) * 0.45))
            data[o]   = UInt8(max(0, min(255, Int(round(nr * alpha)))))
            data[o+1] = UInt8(max(0, min(255, Int(round(g  * alpha)))))
            data[o+2] = UInt8(max(0, min(255, Int(round(nb * alpha)))))
            data[o+3] = UInt8(max(0, min(255, Int(round(255.0 * alpha)))))
        } else {
            let excess = min(r, b) - g
            if excess > 32 && g < 115 {
                let clampVal = g + 20
                data[o] = UInt8(min(r, clampVal))
                data[o+2] = UInt8(min(b, clampVal))
            }
        }
    }
}

func savePNG(_ img: CGImage, to url: URL) {
    guard let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else { return }
    CGImageDestinationAddImage(dest, img, nil)
    CGImageDestinationFinalize(dest)
}

// Character map: (outputId, rawFilename) — uses 3.2MB master for gold_headband, skips duplicate
let charList: [(String, String)] = [
    ("visor_guy", "visor-guy.jpg"),
    ("headband_girl", "headband-girl.jpg"),
    ("bandana_fighter", "red-bandana-fighter.jpg"),
    ("red_headband", "red-headband-girl.jpg"),
    ("ponytail_pro", "ponytail-pro.jpg"),
    ("gold_headband", "Using_the_attached_image_as_1a573677.jpg"),
    ("slick_dark", "slick-dark-hair-guy.jpg"),
    ("bald_warrior", "bald-warrior.jpg"),
    ("old_master", "old-master.jpg"),
    ("vampire", "vampire.jpg"),
    ("mummy", "mummy.jpg"),
    ("werewolf", "werewolf.jpg"),
    ("tribal_mask", "tribal-mask-warrior.jpg"),
    ("red_demon", "red-demon.jpg"),
]

let cols = 12, rows = 5
let cellW = 160, cellH = 216
let outW = cols * cellW, outH = rows * cellH
let footPad = 10

for (id, file) in charList {
    let path = rawDir.appendingPathComponent("char sheets/\(file)").path
    guard var src = loadRGBA(path) else {
        print("WARN: missing \(file)")
        continue
    }
    keyMagenta(&src.data, w: src.w, h: src.h)
    guard let srcCtx = CGContext(data: &src.data, width: src.w, height: src.h, bitsPerComponent: 8, bytesPerRow: src.w * 4, space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue),
          let srcImg = srcCtx.makeImage(),
          let atlasCtx = CGContext(data: nil, width: outW, height: outH, bitsPerComponent: 8, bytesPerRow: outW * 4, space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { continue }
    atlasCtx.interpolationQuality = .high

    let srcCellW = Double(src.w) / Double(cols)
    let srcCellH = Double(src.h) / Double(rows)
    var framesMeta = [[String: Any]]()

    for r in 0..<rows {
        for c in 0..<cols {
            let x0 = Int(round(Double(c) * srcCellW))
            let y0 = Int(round(Double(r) * srcCellH))
            let x1 = min(src.w - 1, Int(round(Double(c + 1) * srcCellW)) - 1)
            let y1 = min(src.h - 1, Int(round(Double(r + 1) * srcCellH)) - 1)

            // Detect tight non-transparent sprite bounds inside cell
            var minX = x1, maxX = x0, minY = y1, maxY = y0
            var found = false
            for y in y0...y1 {
                for x in x0...x1 {
                    if src.data[(y * src.w + x) * 4 + 3] > 20 {
                        found = true
                        if x < minX { minX = x }; if x > maxX { maxX = x }
                        if y < minY { minY = y }; if y > maxY { maxY = y }
                    }
                }
            }
            if !found { continue }
            let bw = maxX - minX + 1, bh = maxY - minY + 1
            let cropRect = CGRect(x: minX, y: minY, width: bw, height: bh)
            guard let subImg = srcImg.cropping(to: cropRect) else { continue }

            // Scale to fit cell with locked feet baseline (footPad from bottom) and horizontal center
            let maxW = Double(cellW - 14), maxH = Double(cellH - footPad - 10)
            let scale = min(maxW / Double(bw), maxH / Double(bh))
            let dw = round(Double(bw) * scale)
            let dh = round(Double(bh) * scale)
            let dx = Double(c * cellW) + round((Double(cellW) - dw) * 0.5)
            // CGContext y=0 is bottom, so row 0 is at top!
            let cellBottomY = Double((rows - 1 - r) * cellH)
            let dy = cellBottomY + Double(footPad)

            atlasCtx.draw(subImg, in: CGRect(x: dx, y: dy, width: dw, height: dh))
            framesMeta.append([
                "col": c, "row": r,
                "x": c * cellW, "y": r * cellH, "w": cellW, "h": cellH,
                "anchorX": 0.5, "anchorY": 1.0 - Double(footPad) / Double(cellH)
            ])
        }
    }

    if let atlasImg = atlasCtx.makeImage() {
        savePNG(atlasImg, to: outCharDir.appendingPathComponent("\(id)_sheet.png"))
        // Export crisp front-idle portrait (col 0, row 0)
        if let port = atlasImg.cropping(to: CGRect(x: 0, y: 0, width: cellW, height: cellH)) {
            savePNG(port, to: outCharDir.appendingPathComponent("\(id).png"))
        }
    }

    let atlasJSON: [String: Any] = [
        "id": id,
        "source": file,
        "grid": ["cols": cols, "rows": rows],
        "cellSize": ["w": cellW, "h": cellH],
        "angles": ["front": [0, 1, 2, 3], "back": [4, 5, 6, 7], "side": [8, 9, 10, 11]],
        "animations": ["idle": 0, "move": 1, "swing": 2, "serve": 3, "reactions": 4],
        "frames": framesMeta
    ]
    if let jsonData = try? JSONSerialization.data(withJSONObject: atlasJSON, options: [.prettyPrinted]) {
        try? jsonData.write(to: outCharDir.appendingPathComponent("\(id).json"))
    }
    print("Processed \(id) (\(file)) -> \(framesMeta.count)/60 frames")
}

// Crop baked net regions from barangay courts for foreground depth-sorting layer
let netCrops: [(String, String, CGRect)] = [
    ("molino2_net.png", "bg-barangay.jpg", CGRect(x: 0.21, y: 0.52, width: 0.58, height: 0.14)),
    ("dulongbayan_net.png", "bg-barangay2.jpg", CGRect(x: 0.21, y: 0.52, width: 0.58, height: 0.14)),
]
for (outName, srcName, normRect) in netCrops {
    let p = rawDir.appendingPathComponent("Court/\(srcName)").path
    guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: p) as CFURL, nil),
          let img = CGImageSourceCreateImageAtIndex(src, 0, nil) else { continue }
    let r = CGRect(
        x: round(normRect.minX * Double(img.width)),
        y: round(normRect.minY * Double(img.height)),
        width: round(normRect.width * Double(img.width)),
        height: round(normRect.height * Double(img.height))
    )
    if let cropped = img.cropping(to: r) {
        savePNG(cropped, to: outCourtDir.appendingPathComponent(outName))
        print("Cropped foreground net layer: \(outName) (\(Int(r.width))x\(Int(r.height)))")
    }
}
print("Swift asset pipeline complete!")
