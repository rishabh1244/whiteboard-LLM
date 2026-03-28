

// Coordinate system from diagram.json:
//
//   Ground line: y = 340  (bottom boundary)
//   Ball base:   x = 362, y = 220
//   Ball size:   76x76
//   Ball bottom edge at rest: 220 + 76 = 296  (hovers above ground)
//
//   Horizontal playfield: x = 100 to 700  (600px wide, center = 400)
//   Vertical drop room:   220 → 264  (ball top can fall ~44px before bottom edge hits ground)
//                         ground(340) - ball_height(76) = 264  ← max y for ball top
//
//   BASE_X = 400 - 76/2 = 362  (ball centered on ground line horizontally)
//   BASE_Y = 220               (resting height)
//
//   govern_x and govern_y return OFFSETS added to BASE_X / BASE_Y in Anim.tsx:
//     final_x = BASE_X + govern_x(x, t)
//     final_y = BASE_Y + govern_y(y, t)

// Horizontal oscillation — swings left/right within the playfield
// Max offset = 200px  →  ball travels from x=162 to x=562  (well within 100–700)
export function govern_x(x: number, t: number): number {
    const amplitude = 200;       // px — half the swing width
    const frequency = 0.0015;    // rad/ms — full cycle ≈ 4189ms (~4 seconds)
    return amplitude * Math.sin(frequency * t);
}

// Vertical bounce — ball drops then snaps back up, like a bouncing ball
// Max offset = 44px  →  ball bottom edge just touches the ground line (340)
//   BASE_Y(220) + 44 = 264  →  264 + 76(height) = 340 ✓

/*
export function govern_y(y: number, t: number): number {
    const maxDrop = 44;          // px — exactly reaches the ground
    const period = 1200;         // ms — one bounce cycle
    const localT = t % period;   // loops 0 → 1200 → 0 ...
    const phase = localT / period; // 0 → 1

    // abs(sin) gives a smooth bounce shape:
    // 0 → rises to peak → falls back to 0, repeat
    // Multiply by maxDrop so peak = ground level
    return maxDrop * Math.abs(Math.sin(Math.PI * phase));
}
*/


export function govern_y(y:number , t: number){
    return y;
}


