import { useEffect, useRef } from "react";

const links = [
  ["left_shoulder","right_shoulder"],["left_shoulder","left_elbow"],["left_elbow","left_wrist"],
  ["right_shoulder","right_elbow"],["right_elbow","right_wrist"],
  ["left_shoulder","left_hip"],["right_shoulder","right_hip"],["left_hip","right_hip"],
  ["left_hip","left_knee"],["left_knee","left_ankle"],["right_hip","right_knee"],["right_knee","right_ankle"]
];
export default function PoseCanvas({ videoRef, pose }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas=ref.current, video=videoRef.current;
    if(!canvas||!video) return;
    const w=video.videoWidth||640,h=video.videoHeight||480;
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext("2d");ctx.clearRect(0,0,w,h);
    if(!pose?.keypoints) return;
    const pts=Object.fromEntries(pose.keypoints.map(p=>[p.name,p]));
    ctx.lineWidth=Math.max(3,w/300);ctx.strokeStyle="#66f7ff";ctx.shadowColor="#66f7ff";ctx.shadowBlur=10;
    links.forEach(([a,b])=>{const p=pts[a],q=pts[b];if(p&&q&&(p.score??0)>.25&&(q.score??0)>.25){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();}});
    Object.values(pts).forEach(p=>{if((p.score??0)>.25){ctx.beginPath();ctx.fillStyle="#d8fbff";ctx.arc(p.x,p.y,Math.max(4,w/180),0,Math.PI*2);ctx.fill();}});
  },[pose,videoRef]);
  return <canvas className="pose-canvas" ref={ref}/>;
}
