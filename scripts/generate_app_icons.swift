import AppKit

struct Palette {
    // background
    let bgA = NSColor(calibratedRed: 0.949, green: 0.906, blue: 0.855, alpha: 1)
    let bgB = NSColor(calibratedRed: 0.780, green: 0.651, blue: 0.545, alpha: 1)
    // Thai cat body fur — warm cream / ivory
    let fur      = NSColor(calibratedRed: 0.960, green: 0.916, blue: 0.850, alpha: 1)
    let furLight = NSColor(calibratedRed: 0.985, green: 0.965, blue: 0.940, alpha: 1)
    // Seal point colours (ears, mask, chin shadow)
    let sealDk   = NSColor(calibratedRed: 0.118, green: 0.060, blue: 0.038, alpha: 1)   // almost black
    let seal     = NSColor(calibratedRed: 0.235, green: 0.135, blue: 0.090, alpha: 1)   // dark brown
    let sealMid  = NSColor(calibratedRed: 0.380, green: 0.240, blue: 0.170, alpha: 1)   // warm mid-brown
    let sealLite = NSColor(calibratedRed: 0.520, green: 0.390, blue: 0.310, alpha: 1)   // mask edge
    // Cheek / muzzle — bright cream
    let muzzle   = NSColor(calibratedRed: 0.988, green: 0.970, blue: 0.945, alpha: 1)
    let chin     = NSColor(calibratedRed: 0.976, green: 0.950, blue: 0.916, alpha: 1)
    // Inner ear — warm brownish-pink (Siamese ear canals are darker than generic pink)
    let earInner = NSColor(calibratedRed: 0.680, green: 0.400, blue: 0.370, alpha: 1)
    // Vivid Thai-blue eyes
    let eyeBlue  = NSColor(calibratedRed: 0.170, green: 0.520, blue: 0.880, alpha: 1)
    let eyeDeep  = NSColor(calibratedRed: 0.055, green: 0.260, blue: 0.640, alpha: 1)
    let pupil    = NSColor(calibratedRed: 0.025, green: 0.022, blue: 0.040, alpha: 1)
    let eyeWhite = NSColor(calibratedRed: 0.860, green: 0.920, blue: 0.978, alpha: 1)
    // Nose leather — dark brownish-pink (seal-point nose)
    let nose     = NSColor(calibratedRed: 0.480, green: 0.245, blue: 0.240, alpha: 1)
    let noseLite = NSColor(calibratedRed: 0.620, green: 0.380, blue: 0.355, alpha: 1)
    // Stroke / misc
    let stroke   = NSColor(calibratedRed: 0.140, green: 0.072, blue: 0.050, alpha: 1)
    let shadow   = NSColor(calibratedWhite: 0.08, alpha: 0.24)
}

let palette = Palette()

// MARK: — helpers

func oval(_ rect: CGRect) -> NSBezierPath { NSBezierPath(ovalIn: rect) }
func roundedRect(_ rect: CGRect, radius: CGFloat) -> NSBezierPath {
    NSBezierPath(roundedRect: rect, xRadius: radius, yRadius: radius)
}

func fillGradient(_ colors: [NSColor], in path: NSBezierPath, angle: CGFloat) {
    NSGraphicsContext.saveGraphicsState()
    path.addClip()
    NSGradient(colors: colors)?.draw(in: path.bounds, angle: angle)
    NSGraphicsContext.restoreGraphicsState()
}

func whisker(from: CGPoint, cp1: CGPoint, cp2: CGPoint, to: CGPoint,
             width: CGFloat, color: NSColor) {
    let p = NSBezierPath()
    p.move(to: from)
    p.curve(to: to, controlPoint1: cp1, controlPoint2: cp2)
    p.lineWidth = width
    p.lineCapStyle = .round
    color.setStroke()
    p.stroke()
}

// MARK: — Thai cat face
//
// AppKit: Y increases upward. headY = chin (bottom), headTop = forehead (top).
// Characteristic Thai-cat traits:
//   • Round "apple" head
//   • Very dark (near-black) ears that merge into forehead mask
//   • Prominent dark "mask" across forehead + around eyes + nose bridge
//   • Cream cheeks and chin contrasting sharply with dark mask
//   • Large, vivid blue eyes
//   • Small brownish-pink nose

func drawThaiFace(in rect: CGRect, includeBackground: Bool) {
    let s  = rect.width
    let cx = rect.midX
    let cy = rect.midY

    // ── 1. Background ──────────────────────────────────────────────────────
    if includeBackground {
        let bgPath = roundedRect(rect, radius: s * 0.22)
        fillGradient([palette.bgA, palette.bgB], in: bgPath, angle: -50)
    }

    // ── 2. Head geometry ───────────────────────────────────────────────────
    let headW   = s * 0.620
    let headH   = s * 0.610
    let headCY  = cy - s * 0.008
    let headX   = cx - headW * 0.5
    let headY   = headCY - headH * 0.5
    let headTop = headY + headH
    let headRect = CGRect(x: headX, y: headY, width: headW, height: headH)

    let chin = CGPoint(x: cx, y: headY + headH * 0.012)
    let leftJaw = CGPoint(x: cx - headW * 0.255, y: headY + headH * 0.145)
    let leftCheek = CGPoint(x: cx - headW * 0.420, y: headY + headH * 0.420)
    let leftTemple = CGPoint(x: cx - headW * 0.350, y: headY + headH * 0.775)
    let topLeft = CGPoint(x: cx - headW * 0.150, y: headTop - headH * 0.020)
    let topRight = CGPoint(x: cx + headW * 0.150, y: headTop - headH * 0.020)
    let rightTemple = CGPoint(x: cx + headW * 0.350, y: headY + headH * 0.775)
    let rightCheek = CGPoint(x: cx + headW * 0.420, y: headY + headH * 0.420)
    let rightJaw = CGPoint(x: cx + headW * 0.255, y: headY + headH * 0.145)

    let headPath = NSBezierPath()
    headPath.move(to: chin)
    headPath.curve(to: leftJaw,
                   controlPoint1: CGPoint(x: cx - headW * 0.085, y: headY + headH * 0.010),
                   controlPoint2: CGPoint(x: cx - headW * 0.205, y: headY + headH * 0.075))
    headPath.curve(to: leftCheek,
                   controlPoint1: CGPoint(x: cx - headW * 0.340, y: headY + headH * 0.205),
                   controlPoint2: CGPoint(x: cx - headW * 0.438, y: headY + headH * 0.305))
    headPath.curve(to: leftTemple,
                   controlPoint1: CGPoint(x: cx - headW * 0.425, y: headY + headH * 0.560),
                   controlPoint2: CGPoint(x: cx - headW * 0.395, y: headY + headH * 0.690))
    headPath.curve(to: topLeft,
                   controlPoint1: CGPoint(x: cx - headW * 0.295, y: headY + headH * 0.875),
                   controlPoint2: CGPoint(x: cx - headW * 0.220, y: headTop + headH * 0.020))
    headPath.curve(to: topRight,
                   controlPoint1: CGPoint(x: cx - headW * 0.050, y: headTop + headH * 0.030),
                   controlPoint2: CGPoint(x: cx + headW * 0.050, y: headTop + headH * 0.030))
    headPath.curve(to: rightTemple,
                   controlPoint1: CGPoint(x: cx + headW * 0.220, y: headTop + headH * 0.020),
                   controlPoint2: CGPoint(x: cx + headW * 0.295, y: headY + headH * 0.875))
    headPath.curve(to: rightCheek,
                   controlPoint1: CGPoint(x: cx + headW * 0.395, y: headY + headH * 0.690),
                   controlPoint2: CGPoint(x: cx + headW * 0.425, y: headY + headH * 0.560))
    headPath.curve(to: rightJaw,
                   controlPoint1: CGPoint(x: cx + headW * 0.438, y: headY + headH * 0.305),
                   controlPoint2: CGPoint(x: cx + headW * 0.340, y: headY + headH * 0.205))
    headPath.curve(to: chin,
                   controlPoint1: CGPoint(x: cx + headW * 0.205, y: headY + headH * 0.075),
                   controlPoint2: CGPoint(x: cx + headW * 0.085, y: headY + headH * 0.010))

    // ── 3. Ears ────────────────────────────────────────────────────────────
    let leftEarOuterBase = CGPoint(x: cx - headW * 0.405, y: headY + headH * 0.770)
    let leftEarInnerBase = CGPoint(x: cx - headW * 0.145, y: headTop - headH * 0.010)
    let leftEarTip = CGPoint(x: cx - headW * 0.265, y: headTop + s * 0.105)
    let rightEarOuterBase = CGPoint(x: cx + headW * 0.405, y: headY + headH * 0.770)
    let rightEarInnerBase = CGPoint(x: cx + headW * 0.145, y: headTop - headH * 0.010)
    let rightEarTip = CGPoint(x: cx + headW * 0.265, y: headTop + s * 0.105)

    let leftEar = NSBezierPath()
    leftEar.move(to: leftEarOuterBase)
    leftEar.curve(to: leftEarTip,
                  controlPoint1: CGPoint(x: cx - headW * 0.390, y: headTop + s * 0.010),
                  controlPoint2: CGPoint(x: cx - headW * 0.320, y: headTop + s * 0.095))
    leftEar.curve(to: leftEarInnerBase,
                  controlPoint1: CGPoint(x: cx - headW * 0.215, y: headTop + s * 0.078),
                  controlPoint2: CGPoint(x: cx - headW * 0.165, y: headTop + s * 0.030))
    leftEar.close()
    fillGradient([palette.sealDk, palette.seal], in: leftEar, angle: 76)

    let rightEar = NSBezierPath()
    rightEar.move(to: rightEarInnerBase)
    rightEar.curve(to: rightEarTip,
                   controlPoint1: CGPoint(x: cx + headW * 0.165, y: headTop + s * 0.030),
                   controlPoint2: CGPoint(x: cx + headW * 0.215, y: headTop + s * 0.078))
    rightEar.curve(to: rightEarOuterBase,
                   controlPoint1: CGPoint(x: cx + headW * 0.320, y: headTop + s * 0.095),
                   controlPoint2: CGPoint(x: cx + headW * 0.390, y: headTop + s * 0.010))
    rightEar.close()
    fillGradient([palette.sealDk, palette.seal], in: rightEar, angle: 104)

    // ── 4. Head base fill ──────────────────────────────────────────────────
    NSGraphicsContext.saveGraphicsState()
    let sdw = NSShadow()
    sdw.shadowOffset = CGSize(width: 0, height: -s * 0.014)
    sdw.shadowBlurRadius = s * 0.050
    sdw.shadowColor = palette.shadow
    sdw.set()
    palette.fur.setFill()
    headPath.fill()
    NSGraphicsContext.restoreGraphicsState()

    NSGraphicsContext.saveGraphicsState()
    headPath.addClip()
    NSGradient(colors: [palette.furLight, palette.fur])?
        .draw(in: headRect, angle: 84)
    NSGraphicsContext.restoreGraphicsState()

    // ── 5. Seal-point mask ────────────────────────────────────────────────
    let maskPath = NSBezierPath()
    maskPath.move(to: CGPoint(x: cx - headW * 0.305, y: headTop - headH * 0.015))
    maskPath.curve(to: CGPoint(x: cx - headW * 0.365, y: headY + headH * 0.560),
                   controlPoint1: CGPoint(x: cx - headW * 0.365, y: headTop - headH * 0.070),
                   controlPoint2: CGPoint(x: cx - headW * 0.405, y: headY + headH * 0.495))
    maskPath.curve(to: CGPoint(x: cx - headW * 0.190, y: headY + headH * 0.300),
                   controlPoint1: CGPoint(x: cx - headW * 0.332, y: headY + headH * 0.470),
                   controlPoint2: CGPoint(x: cx - headW * 0.265, y: headY + headH * 0.350))
    maskPath.curve(to: CGPoint(x: cx, y: headY + headH * 0.235),
                   controlPoint1: CGPoint(x: cx - headW * 0.120, y: headY + headH * 0.265),
                   controlPoint2: CGPoint(x: cx - headW * 0.050, y: headY + headH * 0.240))
    maskPath.curve(to: CGPoint(x: cx + headW * 0.190, y: headY + headH * 0.300),
                   controlPoint1: CGPoint(x: cx + headW * 0.050, y: headY + headH * 0.240),
                   controlPoint2: CGPoint(x: cx + headW * 0.120, y: headY + headH * 0.265))
    maskPath.curve(to: CGPoint(x: cx + headW * 0.365, y: headY + headH * 0.560),
                   controlPoint1: CGPoint(x: cx + headW * 0.265, y: headY + headH * 0.350),
                   controlPoint2: CGPoint(x: cx + headW * 0.332, y: headY + headH * 0.470))
    maskPath.curve(to: CGPoint(x: cx + headW * 0.305, y: headTop - headH * 0.015),
                   controlPoint1: CGPoint(x: cx + headW * 0.405, y: headY + headH * 0.495),
                   controlPoint2: CGPoint(x: cx + headW * 0.365, y: headTop - headH * 0.070))
    maskPath.curve(to: CGPoint(x: cx - headW * 0.305, y: headTop - headH * 0.015),
                   controlPoint1: CGPoint(x: cx + headW * 0.170, y: headTop + headH * 0.025),
                   controlPoint2: CGPoint(x: cx - headW * 0.170, y: headTop + headH * 0.025))

    NSGraphicsContext.saveGraphicsState()
    headPath.addClip()
    fillGradient([
        palette.seal.withAlphaComponent(0.16),
        palette.seal.withAlphaComponent(0.68),
        palette.sealDk.withAlphaComponent(0.96)
    ], in: maskPath, angle: 90)
    NSGraphicsContext.restoreGraphicsState()

    let browRect = CGRect(x: cx - headW * 0.260,
                          y: headY + headH * 0.505,
                          width: headW * 0.520,
                          height: headH * 0.280)
    NSGraphicsContext.saveGraphicsState()
    headPath.addClip()
    let browPath = roundedRect(browRect, radius: browRect.height * 0.40)
    browPath.addClip()
    NSGradient(colors: [
        palette.sealLite.withAlphaComponent(0.0),
        palette.seal.withAlphaComponent(0.28),
        palette.sealDk.withAlphaComponent(0.70)
    ])?.draw(in: browRect, angle: 90)
    NSGraphicsContext.restoreGraphicsState()

    let bridgeRect = CGRect(x: cx - headW * 0.118,
                            y: headY + headH * 0.238,
                            width: headW * 0.236,
                            height: headH * 0.350)
    NSGraphicsContext.saveGraphicsState()
    headPath.addClip()
    let bridgePath = roundedRect(bridgeRect, radius: bridgeRect.width * 0.48)
    bridgePath.addClip()
    NSGradient(colors: [
        palette.sealMid.withAlphaComponent(0.0),
        palette.seal.withAlphaComponent(0.45),
        palette.sealDk.withAlphaComponent(0.66)
    ])?.draw(in: bridgeRect, angle: 90)
    NSGraphicsContext.restoreGraphicsState()

    let cheekY = headY + headH * 0.158
    let cheekW = headW * 0.235
    let cheekH = headH * 0.315
    let leftCheekLight = oval(CGRect(x: cx - headW * 0.305, y: cheekY, width: cheekW, height: cheekH))
    let rightCheekLight = oval(CGRect(x: cx + headW * 0.070, y: cheekY, width: cheekW, height: cheekH))
    NSGraphicsContext.saveGraphicsState()
    headPath.addClip()
    fillGradient([palette.muzzle.withAlphaComponent(0.92), palette.muzzle.withAlphaComponent(0.12)],
                 in: leftCheekLight, angle: 14)
    fillGradient([palette.muzzle.withAlphaComponent(0.92), palette.muzzle.withAlphaComponent(0.12)],
                 in: rightCheekLight, angle: 166)
    NSGraphicsContext.restoreGraphicsState()

    let chinRect = CGRect(x: cx - headW * 0.225,
                          y: headY + headH * 0.015,
                          width: headW * 0.450,
                          height: headH * 0.245)
    let chinPath = roundedRect(chinRect, radius: chinRect.height * 0.52)
    NSGraphicsContext.saveGraphicsState()
    headPath.addClip()
    fillGradient([palette.chin, palette.muzzle, palette.muzzle.withAlphaComponent(0.20)],
                 in: chinPath, angle: 90)
    NSGraphicsContext.restoreGraphicsState()

    // ── 6. Inner ear ───────────────────────────────────────────────────────
    let leftInner = NSBezierPath()
    leftInner.move(to: CGPoint(x: cx - headW * 0.340, y: headY + headH * 0.775))
    leftInner.curve(to: CGPoint(x: cx - headW * 0.257, y: headTop + s * 0.070),
                    controlPoint1: CGPoint(x: cx - headW * 0.335, y: headTop - s * 0.005),
                    controlPoint2: CGPoint(x: cx - headW * 0.292, y: headTop + s * 0.058))
    leftInner.curve(to: CGPoint(x: cx - headW * 0.190, y: headTop + s * 0.010),
                    controlPoint1: CGPoint(x: cx - headW * 0.225, y: headTop + s * 0.050),
                    controlPoint2: CGPoint(x: cx - headW * 0.205, y: headTop + s * 0.016))
    leftInner.close()
    fillGradient([palette.earInner, palette.earInner.withAlphaComponent(0.18)], in: leftInner, angle: 84)

    let rightInner = NSBezierPath()
    rightInner.move(to: CGPoint(x: cx + headW * 0.190, y: headTop + s * 0.010))
    rightInner.curve(to: CGPoint(x: cx + headW * 0.257, y: headTop + s * 0.070),
                     controlPoint1: CGPoint(x: cx + headW * 0.205, y: headTop + s * 0.016),
                     controlPoint2: CGPoint(x: cx + headW * 0.225, y: headTop + s * 0.050))
    rightInner.curve(to: CGPoint(x: cx + headW * 0.340, y: headY + headH * 0.775),
                     controlPoint1: CGPoint(x: cx + headW * 0.292, y: headTop + s * 0.058),
                     controlPoint2: CGPoint(x: cx + headW * 0.335, y: headTop - s * 0.005))
    rightInner.close()
    fillGradient([palette.earInner, palette.earInner.withAlphaComponent(0.18)], in: rightInner, angle: 96)

    // ── 7. Eyes ────────────────────────────────────────────────────────────
    let eyeY  = headY + headH * 0.445
    let eyeOX = headW * 0.207
    let eyeW  = headW * 0.245
    let eyeH  = headH * 0.152

    func drawEye(centreX: CGFloat, tilt: CGFloat) {
        let eyeRect = CGRect(x: centreX - eyeW * 0.5, y: eyeY - eyeH * 0.5, width: eyeW, height: eyeH)

        func almondPath(in rect: CGRect) -> NSBezierPath {
            let path = NSBezierPath()
            let left = CGPoint(x: rect.minX, y: rect.midY)
            let right = CGPoint(x: rect.maxX, y: rect.midY)
            path.move(to: left)
            path.curve(to: right,
                       controlPoint1: CGPoint(x: rect.minX + rect.width * 0.24, y: rect.maxY + rect.height * 0.52),
                       controlPoint2: CGPoint(x: rect.maxX - rect.width * 0.24, y: rect.maxY + rect.height * 0.36))
            path.curve(to: left,
                       controlPoint1: CGPoint(x: rect.maxX - rect.width * 0.22, y: rect.minY - rect.height * 0.18),
                       controlPoint2: CGPoint(x: rect.minX + rect.width * 0.22, y: rect.minY - rect.height * 0.30))
            path.close()
            return path
        }

        let xform = NSAffineTransform()
        xform.translateX(by: centreX, yBy: eyeY)
        xform.rotate(byRadians: tilt)
        xform.translateX(by: -centreX, yBy: -eyeY)

        NSGraphicsContext.saveGraphicsState()
        xform.concat()

        let sclera = almondPath(in: eyeRect)
        palette.eyeWhite.setFill()
        sclera.fill()

        let irisRect = CGRect(x: centreX - eyeW * 0.305,
                              y: eyeY - eyeH * 0.445,
                              width: eyeW * 0.610,
                              height: eyeH * 0.890)
        let irisPath = oval(irisRect)
        NSGraphicsContext.saveGraphicsState()
        sclera.addClip()
        NSGradient(colors: [palette.eyeBlue, palette.eyeDeep])?
            .draw(in: irisRect, angle: 86)
        NSColor.black.withAlphaComponent(0.16).setFill()
        irisPath.fill()
        NSGraphicsContext.restoreGraphicsState()

        let pupilRect = CGRect(x: centreX - eyeW * 0.068,
                               y: eyeY - eyeH * 0.395,
                               width: eyeW * 0.136,
                               height: eyeH * 0.790)
        let pupilPath = roundedRect(pupilRect, radius: pupilRect.width * 0.55)
        palette.pupil.setFill()
        pupilPath.fill()

        NSColor.white.withAlphaComponent(0.88).setFill()
        oval(CGRect(x: centreX - eyeW * 0.120,
                    y: eyeY + eyeH * 0.145,
                    width: eyeW * 0.125,
                    height: eyeW * 0.125)).fill()
        NSColor.white.withAlphaComponent(0.38).setFill()
        oval(CGRect(x: centreX + eyeW * 0.092,
                    y: eyeY - eyeH * 0.028,
                    width: eyeW * 0.070,
                    height: eyeW * 0.070)).fill()

        palette.stroke.withAlphaComponent(0.84).setStroke()
        sclera.lineWidth = s * 0.006
        sclera.stroke()

        NSGraphicsContext.restoreGraphicsState()
    }

    drawEye(centreX: cx - eyeOX, tilt: 0.10)
    drawEye(centreX: cx + eyeOX, tilt: -0.10)

    // ── 8. Nose ────────────────────────────────────────────────────────────
    let noseW  = headW * 0.095
    let noseH  = noseW * 0.72
    let noseCY = headY + headH * 0.205
    let nosePath = NSBezierPath()
    nosePath.move(to: CGPoint(x: cx, y: noseCY + noseH * 0.48))
    nosePath.curve(to: CGPoint(x: cx - noseW * 0.50, y: noseCY - noseH * 0.18),
                   controlPoint1: CGPoint(x: cx - noseW * 0.15, y: noseCY + noseH * 0.18),
                   controlPoint2: CGPoint(x: cx - noseW * 0.40, y: noseCY + noseH * 0.02))
    nosePath.curve(to: CGPoint(x: cx + noseW * 0.50, y: noseCY - noseH * 0.18),
                   controlPoint1: CGPoint(x: cx - noseW * 0.18, y: noseCY - noseH * 0.58),
                   controlPoint2: CGPoint(x: cx + noseW * 0.18, y: noseCY - noseH * 0.58))
    nosePath.curve(to: CGPoint(x: cx, y: noseCY + noseH * 0.48),
                   controlPoint1: CGPoint(x: cx + noseW * 0.40, y: noseCY + noseH * 0.02),
                   controlPoint2: CGPoint(x: cx + noseW * 0.15, y: noseCY + noseH * 0.18))
    fillGradient([palette.noseLite, palette.nose], in: nosePath, angle: 90)
    NSColor.white.withAlphaComponent(0.22).setFill()
    oval(CGRect(x: cx - noseW * 0.10, y: noseCY + noseH * 0.10, width: noseW * 0.20, height: noseH * 0.18)).fill()

    // ── 9. Mouth ───────────────────────────────────────────────────────────
    let mouthTop = noseCY - noseH * 0.18
    let mouthPath = NSBezierPath()
    mouthPath.move(to: CGPoint(x: cx, y: mouthTop))
    mouthPath.line(to: CGPoint(x: cx, y: mouthTop - headH * 0.045))
    mouthPath.move(to: CGPoint(x: cx, y: mouthTop - headH * 0.045))
    mouthPath.curve(to: CGPoint(x: cx - headW * 0.090, y: mouthTop - headH * 0.028),
                    controlPoint1: CGPoint(x: cx - headW * 0.018, y: mouthTop - headH * 0.075),
                    controlPoint2: CGPoint(x: cx - headW * 0.060, y: mouthTop - headH * 0.068))
    mouthPath.move(to: CGPoint(x: cx, y: mouthTop - headH * 0.045))
    mouthPath.curve(to: CGPoint(x: cx + headW * 0.090, y: mouthTop - headH * 0.028),
                    controlPoint1: CGPoint(x: cx + headW * 0.018, y: mouthTop - headH * 0.075),
                    controlPoint2: CGPoint(x: cx + headW * 0.060, y: mouthTop - headH * 0.068))
    mouthPath.lineWidth = headW * 0.012
    mouthPath.lineCapStyle = .round
    palette.stroke.withAlphaComponent(0.50).setStroke()
    mouthPath.stroke()

    // ── 10. Head outline ───────────────────────────────────────────────────
    palette.stroke.withAlphaComponent(0.18).setStroke()
    headPath.lineWidth = s * 0.0035
    headPath.stroke()

    // ── 11. Whiskers ───────────────────────────────────────────────────────
    let whiskerY = headY + headH * 0.190
    let leftRoot = CGPoint(x: cx - headW * 0.088, y: whiskerY)
    let rightRoot = CGPoint(x: cx + headW * 0.088, y: whiskerY)
    let whiskerColor = palette.stroke.withAlphaComponent(0.34)
    let whiskerWidth = s * 0.007
    let whiskerReach = s * 0.175

    whisker(from: rightRoot,
            cp1: CGPoint(x: rightRoot.x + whiskerReach * 0.34, y: rightRoot.y + s * 0.010),
            cp2: CGPoint(x: rightRoot.x + whiskerReach * 0.78, y: rightRoot.y + s * 0.014),
            to: CGPoint(x: rightRoot.x + whiskerReach, y: rightRoot.y + s * 0.008),
            width: whiskerWidth, color: whiskerColor)
    whisker(from: CGPoint(x: rightRoot.x, y: rightRoot.y - s * 0.018),
            cp1: CGPoint(x: rightRoot.x + whiskerReach * 0.34, y: rightRoot.y - s * 0.018),
            cp2: CGPoint(x: rightRoot.x + whiskerReach * 0.80, y: rightRoot.y - s * 0.030),
            to: CGPoint(x: rightRoot.x + whiskerReach, y: rightRoot.y - s * 0.040),
            width: whiskerWidth, color: whiskerColor)
    whisker(from: leftRoot,
            cp1: CGPoint(x: leftRoot.x - whiskerReach * 0.34, y: leftRoot.y + s * 0.010),
            cp2: CGPoint(x: leftRoot.x - whiskerReach * 0.78, y: leftRoot.y + s * 0.014),
            to: CGPoint(x: leftRoot.x - whiskerReach, y: leftRoot.y + s * 0.008),
            width: whiskerWidth, color: whiskerColor)
    whisker(from: CGPoint(x: leftRoot.x, y: leftRoot.y - s * 0.018),
            cp1: CGPoint(x: leftRoot.x - whiskerReach * 0.34, y: leftRoot.y - s * 0.018),
            cp2: CGPoint(x: leftRoot.x - whiskerReach * 0.80, y: leftRoot.y - s * 0.030),
            to: CGPoint(x: leftRoot.x - whiskerReach, y: leftRoot.y - s * 0.040),
            width: whiskerWidth, color: whiskerColor)
}

// MARK: — PNG output

func pngData(size: CGFloat, draw: () -> Void) -> Data? {
    let image = NSImage(size: NSSize(width: size, height: size))
    image.lockFocus()
    NSGraphicsContext.current?.imageInterpolation = .high
    draw()
    image.unlockFocus()
    guard let tiff = image.tiffRepresentation,
          let rep  = NSBitmapImageRep(data: tiff) else { return nil }
    return rep.representation(using: .png, properties: [:])
}

func writeIcon(path: String, size: CGFloat, includeBackground: Bool) throws {
    guard let data = pngData(size: size, draw: {
        NSColor.clear.setFill()
        NSRect(x: 0, y: 0, width: size, height: size).fill()
        drawThaiFace(in: CGRect(x: 0, y: 0, width: size, height: size),
                     includeBackground: includeBackground)
    }) else {
        throw NSError(domain: "icon", code: 1)
    }
    try data.write(to: URL(fileURLWithPath: path))
}

try writeIcon(path: "assets/icon.png",          size: 1024, includeBackground: true)
try writeIcon(path: "assets/adaptive-icon.png", size: 1024, includeBackground: false)
try writeIcon(path: "assets/favicon.png",        size: 256,  includeBackground: true)
print("icons-written")