// The section is drawn in metres. X runs from head to crank, Y up.
// Both poppets seat at -101 mm and move 35 mm at full lift.
// Freeze the last charge independently of the continuing nozzle in the port.
export function recorder() {
  let cycle, last, trapped;
  return (t, air, fuel, turning, reset=false) => {
    const seq=Math.floor(t/4), a=t-4*seq;
    if(reset||!turning||seq!==cycle||last>t) trapped=null;
    cycle=seq;
    last=t;
    if (!turning) return {air:false,fuel:false,lit:false,spark:false};
    const current={air:!!air, fuel:!!(air && fuel)};
    if(a>=1) trapped??=current;
    const charge=trapped??current, fired=a>=335/180;
    return {...charge,lit:charge.fuel && fired,spark:fired && a<345/180};
  };
}

export function passage(t, crown, turn, air, burned) {
  const a=((t%4)+4)%4, intake=a<1;
  const lift=turn && air && (intake||a>=3) ? Math.sin(a*Math.PI)**2:0;
  const face=-.101+.035*lift;
  // Keep every strand between the valve margin and the swept piston face.
  const end=Math.max(-.095,crown-.008), gap=Math.max(0,end-face);
  return {intake, lift, face, end, gap, burned:!intake && burned};
}
