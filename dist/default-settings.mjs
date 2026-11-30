// User-approved default snapshot, captured from the live controls on 2026-11-30.
// Later edits remain saved locally; reset actions return to this snapshot.
export const APP_DEFAULTS=Object.freeze({
  expression:Object.freeze({smile:.05,laugh:.65,jaw:.15,hold:220,smoothing:100,cooldown:1400}),
  physics:Object.freeze({restitution:.95,amount:72}),
  pop:Object.freeze({
    look:'wealth',wealthTokens:Object.freeze(['coin','bill','ingot','pig']),
    positionMode:'screen',burst1X:.36,burst1Y:.195,burst2X:.745,burst2Y:.25,
    bagSize:1.2,bagOutline:0,outlineWidth:1.6,size:1.6,contrast:1,trail:.8,
    duration:1,gap:.2,spread:360,direction:-90,speed:1.2,gravity:1,
    points:5,inner:.4,rounding:.12,ink:0,bounce:.95,hitSize:1,hitLife:.15
  })
});
