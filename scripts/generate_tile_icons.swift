// generate_tile_icons.swift
// Renders the Thai cat game tile (identical to getCatSpriteXml("thai") + backdrop
// gradient) and saves icon.png / adaptive-icon.png / splash-icon.png / favicon.png.
//
// Run from the project root:
//   swift scripts/generate_tile_icons.swift

import AppKit

// MARK: - SVG source (mirrors getCatSpriteXml("thai") + buildSpecialMarks("thai"))

let catSvg = """
<svg width="164" height="164" viewBox="0 0 164 164" fill="none" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="82" cy="137" rx="40" ry="12" fill="#5c433e" opacity="0.14"/>
  <path d="M118 111c17 5 28 21 24 37-8 2-16-1-22-8 3-10-1-20-8-30" fill="#f4dbc0"/>
  <path d="M122 113c13 5 21 15 20 29" fill="none" stroke="#5c433e" stroke-width="5" stroke-linecap="round" opacity="0.45"/>
  <ellipse cx="82" cy="103" rx="36" ry="32" fill="#f4dbc0"/>
  <ellipse cx="82" cy="103" rx="26" ry="21" fill="#f6ecdf" opacity="0.24"/>
  <ellipse cx="62" cy="122" rx="10" ry="16" fill="#f4dbc0"/>
  <ellipse cx="102" cy="122" rx="10" ry="16" fill="#f4dbc0"/>
  <ellipse cx="66" cy="132" rx="12" ry="7" fill="#f6ecdf" opacity="0.9"/>
  <ellipse cx="98" cy="132" rx="12" ry="7" fill="#f6ecdf" opacity="0.9"/>
  <path d="M52 54 66 22l18 20" fill="#f4dbc0"/>
  <path d="M112 54 98 22 80 42" fill="#f4dbc0"/>
  <path d="M56 49 65 29l9 13" fill="#f6b9b0" opacity="0.95"/>
  <path d="M108 49 99 29l-9 13" fill="#f6b9b0" opacity="0.95"/>
  <circle cx="82" cy="62" r="34" fill="#f4dbc0"/>
  <!-- thai special marks -->
  <path d="M64 58c9-11 27-11 36 0v20c-6 8-13 12-18 12s-12-4-18-12V58Z" fill="#6a4a45" opacity="0.98"/>
  <ellipse cx="46" cy="50" rx="12" ry="16" fill="#6a4a45"/>
  <ellipse cx="118" cy="50" rx="12" ry="16" fill="#6a4a45"/>
  <path d="M123 111c12 4 20 17 16 31-6 1-10-1-13-5 1-8-1-16-6-26l3 0Z" fill="#6a4a45"/>
  <!-- eyes -->
  <ellipse cx="67" cy="62" rx="8" ry="11" fill="#ffffff" opacity="0.7"/>
  <ellipse cx="97" cy="62" rx="8" ry="11" fill="#ffffff" opacity="0.7"/>
  <ellipse cx="67" cy="64" rx="5" ry="7" fill="#204d5d"/>
  <ellipse cx="97" cy="64" rx="5" ry="7" fill="#204d5d"/>
  <circle cx="68" cy="61" r="1.8" fill="#ffffff"/>
  <circle cx="98" cy="61" r="1.8" fill="#ffffff"/>
  <!-- muzzle -->
  <ellipse cx="82" cy="83" rx="18" ry="13" fill="#f6ecdf"/>
  <path d="M76 79c3-3 9-3 12 0-1 4-4 6-6 6s-5-2-6-6Z" fill="#8e554f"/>
  <path d="M82 84v8" stroke="#5c433e" stroke-width="3" stroke-linecap="round"/>
  <path d="M82 92c-5 4-10 5-14 4" stroke="#5c433e" stroke-width="3" stroke-linecap="round"/>
  <path d="M82 92c5 4 10 5 14 4" stroke="#5c433e" stroke-width="3" stroke-linecap="round"/>
  <!-- whiskers -->
  <path d="M63 83c-8-2-14-2-20 0" stroke="#5c433e" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
  <path d="M63 88c-8 0-14 1-20 4" stroke="#5c433e" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
  <path d="M101 83c8-2 14-2 20 0" stroke="#5c433e" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
  <path d="M101 88c8 0 14 1 20 4" stroke="#5c433e" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
</svg>
"""

// Thai breed backdrop: ["#f8e6cf", "#d0a98f"]
// Full tile SVG: backdrop gradient rect + cat sprite centred at 88% of tile size
func buildTileSvg(tileSize: Int) -> String {
    let ts = tileSize
    let catSize = Int(Double(tileSize) * 0.88)
    let offset = (tileSize - catSize) / 2
    // Embed the cat SVG as a nested <svg> inside the tile
    let catSvgEscaped = catSvg
        .replacingOccurrences(of: "<svg ", with: "<svg x=\"\(offset)\" y=\"\(offset)\" width=\"\(catSize)\" height=\"\(catSize)\" ")
    return """
    <svg width="\(ts)" height="\(ts)" viewBox="0 0 \(ts) \(ts)" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f8e6cf"/>
          <stop offset="100%" stop-color="#d0a98f"/>
        </linearGradient>
      </defs>
      <rect width="\(ts)" height="\(ts)" fill="url(#bg)"/>
      \(catSvgEscaped)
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

func writeIcon(path: String, tileSize: Int, outputSize: Int) throws {
    let svg = buildTileSvg(tileSize: tileSize)
    guard let data = pngData(svgString: svg, outputSize: outputSize) else {
        throw NSError(domain: "IconGen", code: 1,
                      userInfo: [NSLocalizedDescriptionKey: "Failed to render \(path)"])
    }
    try data.write(to: URL(fileURLWithPath: path))
    print("wrote \(path) (\(outputSize)px)")
}

// MARK: - Output

// icon.png — app icon with background, 1024px
try writeIcon(path: "assets/icon.png", tileSize: 1024, outputSize: 1024)

// adaptive-icon.png — foreground only for Android adaptive icon.
// Android clips to a circle/squircle so we keep the full tile (gradient bg included)
// at a larger canvas so the cat is fully visible inside the safe zone.
try writeIcon(path: "assets/adaptive-icon.png", tileSize: 1024, outputSize: 1024)

// splash-icon.png — used in Expo splash, smaller canvas
try writeIcon(path: "assets/splash-icon.png", tileSize: 512, outputSize: 512)

// favicon.png
try writeIcon(path: "assets/favicon.png", tileSize: 196, outputSize: 196)

print("done")
