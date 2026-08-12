// generate_tile_icons.swift
// Renders a Mahjong-style launcher icon using the same cat artwork language
// as the cat tiles in Stray Cats Mahjong.
//
// Run from the project root:
//   swift scripts/generate_tile_icons.swift

import AppKit

// MARK: - Ginger Mahjong cat sprite (mirrors getCatSpriteXml("ginger"))

let catSvg = """
<svg width="164" height="164" viewBox="0 0 164 164" fill="none" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="82" cy="137" rx="40" ry="12" fill="#b66723" opacity="0.14"/>
  <path d="M118 111c17 5 28 21 24 37-8 2-16-1-22-8 3-10-1-20-8-30" fill="#ef9c42"/>
  <path d="M122 113c13 5 21 15 20 29" fill="none" stroke="#b66723" stroke-width="5" stroke-linecap="round" opacity="0.45"/>
  <ellipse cx="82" cy="103" rx="36" ry="32" fill="#ef9c42"/>
  <ellipse cx="82" cy="103" rx="26" ry="21" fill="#ffe3c7" opacity="0.24"/>
  <ellipse cx="62" cy="122" rx="10" ry="16" fill="#ef9c42"/>
  <ellipse cx="102" cy="122" rx="10" ry="16" fill="#ef9c42"/>
  <ellipse cx="66" cy="132" rx="12" ry="7" fill="#ffe3c7" opacity="0.9"/>
  <ellipse cx="98" cy="132" rx="12" ry="7" fill="#ffe3c7" opacity="0.9"/>
  <path d="M52 54 66 22l18 20" fill="#ef9c42"/>
  <path d="M112 54 98 22 80 42" fill="#ef9c42"/>
  <path d="M56 49 65 29l9 13" fill="#f0b395" opacity="0.95"/>
  <path d="M108 49 99 29l-9 13" fill="#f0b395" opacity="0.95"/>
  <circle cx="82" cy="62" r="34" fill="#ef9c42"/>
  <path d="M66 45h6v28h-6z" fill="#d77a25" opacity="0.95"/>
  <path d="M79 42h6v31h-6z" fill="#d77a25" opacity="0.95"/>
  <path d="M92 45h6v28h-6z" fill="#d77a25" opacity="0.95"/>
  <path d="M56 92c8 4 13 10 15 18" fill="none" stroke="#d77a25" stroke-width="5" stroke-linecap="round"/>
  <path d="M108 92c-8 4-13 10-15 18" fill="none" stroke="#d77a25" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="67" cy="62" rx="8" ry="11" fill="#ffffff" opacity="0.7"/>
  <ellipse cx="97" cy="62" rx="8" ry="11" fill="#ffffff" opacity="0.7"/>
  <ellipse cx="67" cy="64" rx="5" ry="7" fill="#6d4f1b"/>
  <ellipse cx="97" cy="64" rx="5" ry="7" fill="#6d4f1b"/>
  <circle cx="68" cy="61" r="1.8" fill="#ffffff"/>
  <circle cx="98" cy="61" r="1.8" fill="#ffffff"/>
  <ellipse cx="82" cy="83" rx="18" ry="13" fill="#ffe3c7"/>
  <path d="M76 79c3-3 9-3 12 0-1 4-4 6-6 6s-5-2-6-6Z" fill="#bb6d51"/>
  <path d="M82 84v8" stroke="#b66723" stroke-width="3" stroke-linecap="round"/>
  <path d="M82 92c-5 4-10 5-14 4" stroke="#b66723" stroke-width="3" stroke-linecap="round"/>
  <path d="M82 92c5 4 10 5 14 4" stroke="#b66723" stroke-width="3" stroke-linecap="round"/>
  <path d="M63 83c-8-2-14-2-20 0" stroke="#b66723" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
  <path d="M63 88c-8 0-14 1-20 4" stroke="#b66723" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
  <path d="M101 83c8-2 14-2 20 0" stroke="#b66723" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
  <path d="M101 88c8 0 14 1 20 4" stroke="#b66723" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
</svg>
"""

func buildTileSvg(tileSize: Int, transparentBackground: Bool) -> String {
    let ts = tileSize
    let margin = Int(Double(tileSize) * 0.04)
    let tileX = margin
    let tileY = margin
    let tileW = ts - margin * 2
    let tileH = ts - margin * 2
    let tileRadius = Int(Double(tileW) * 0.13)
    let frameInset = Int(Double(tileW) * 0.08)
    let artX = tileX + frameInset
    let artY = tileY + frameInset
    let artW = tileW - frameInset * 2
    let artH = tileH - frameInset * 2 - Int(Double(tileH) * 0.06)
    let catSize = Int(Double(min(artW, artH)) * 0.86)
    let catX = artX + (artW - catSize) / 2
    let catY = artY + Int(Double(artH - catSize) * 0.1)

    let catSvgPositioned = catSvg
        .replacingOccurrences(of: "<svg ", with: "<svg x=\"\(catX)\" y=\"\(catY)\" width=\"\(catSize)\" height=\"\(catSize)\" ")

    let backgroundLayer = transparentBackground
        ? ""
        : "<rect width=\"\(ts)\" height=\"\(ts)\" fill=\"url(#bg)\"/>"

    return """
    <svg width="\(ts)" height="\(ts)" viewBox="0 0 \(ts) \(ts)" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fde7b4"/>
          <stop offset="100%" stop-color="#d4873a"/>
        </linearGradient>
        <linearGradient id="tileFace" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff8ee"/>
          <stop offset="100%" stop-color="#ead9b9"/>
        </linearGradient>
      </defs>
      \(backgroundLayer)
      <rect x="\(tileX + 10)" y="\(tileY + 18)" width="\(tileW)" height="\(tileH)" rx="\(tileRadius)" fill="#5e3d23" opacity="0.22"/>
      <rect x="\(tileX)" y="\(tileY)" width="\(tileW)" height="\(tileH)" rx="\(tileRadius)" fill="url(#tileFace)" stroke="#7c5337" stroke-width="14"/>
      <rect x="\(tileX + 20)" y="\(tileY + 20)" width="\(tileW - 40)" height="\(tileH - 40)" rx="\(tileRadius - 12)" fill="none" stroke="#fffcf5" stroke-opacity="0.52" stroke-width="5"/>
      <rect x="\(artX)" y="\(artY)" width="\(artW)" height="\(artH)" rx="\(Int(Double(tileRadius) * 0.48))" fill="#fffaf2" stroke="#eadfc9" stroke-width="4"/>
      \(catSvgPositioned)
    </svg>
    """
}

// MARK: - Render helpers

func pngData(svgString: String, outputSize: Int) -> Data? {
    guard let svgData = svgString.data(using: .utf8),
          let srcImage = NSImage(data: svgData) else {
        print("ERROR: Could not load SVG into NSImage")
        return nil
    }

    let bmp = NSBitmapImageRep(bitmapDataPlanes: nil,
                               pixelsWide: outputSize,
                               pixelsHigh: outputSize,
                               bitsPerSample: 8,
                               samplesPerPixel: 4,
                               hasAlpha: true,
                               isPlanar: false,
                               colorSpaceName: .deviceRGB,
                               bytesPerRow: 0,
                               bitsPerPixel: 0)!

    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bmp)
    srcImage.draw(in: CGRect(x: 0, y: 0, width: outputSize, height: outputSize))
    NSGraphicsContext.restoreGraphicsState()

    return bmp.representation(using: .png, properties: [:])
}

func writeIcon(path: String, tileSize: Int, outputSize: Int, transparentBackground: Bool = false) throws {
  let svg = buildTileSvg(tileSize: tileSize, transparentBackground: transparentBackground)
    guard let data = pngData(svgString: svg, outputSize: outputSize) else {
        throw NSError(domain: "IconGen", code: 1,
                      userInfo: [NSLocalizedDescriptionKey: "Failed to render \(path)"])
    }
    try data.write(to: URL(fileURLWithPath: path))
    print("wrote \(path) (\(outputSize)px)")
}

// MARK: - Output

try writeIcon(path: "assets/icon.png", tileSize: 1024, outputSize: 1024)
try writeIcon(path: "assets/adaptive-icon.png", tileSize: 1024, outputSize: 1024, transparentBackground: true)
try writeIcon(path: "assets/splash-icon.png", tileSize: 512, outputSize: 512)
try writeIcon(path: "assets/favicon.png", tileSize: 196, outputSize: 196)

print("done")
