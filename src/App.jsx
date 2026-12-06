import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, Award, Camera, ChevronRight, CircleHelp, Dumbbell, Flame, Gamepad2, Home, Medal, Pause, Shield, Sparkles, Target, Trophy, Volume2, VolumeX, X, Star } from "lucide-react";
import { motion } from "framer-motion";
import { exercises, createDetector } from "./exercises/detectors.js";
import { useCamera, usePoseEngine } from "./hooks/usePoseEngine.js";
import PoseCanvas from "./components/PoseCanvas.jsx";
import { achievements, challengeProgress, collectAchievements, dailyChallenge, localDateKey, totalFor } from "./game/progression.js";
import { playTone, setMuted } from "./utils/sound.js";

const STORE="posefit-arena-v1";
const initial={xp:0,level:1,workouts:0,totalReps:0,streak:0,history:[],best:{},exerciseTotals:{},achievements:[],lastWorkoutDate:null};
function readSave(){try{return {...initial,...JSON.parse(localStorage.getItem(STORE)||"{}")};}catch{return {...initial};}}
function levelFor(xp){return Math.floor(xp/250)+1;}
function sessionXp(reps,exercise,goalBonus){return reps*exercise.xp+Math.floor(reps/5)*10+goalBonus;}
function App(){
  const [save,setSave]=useState(readSave);
  const [page,setPage]=useState("home");
  const [selected,setSelected]=useState(exercises[0]);
  const [target,setTarget]=useState(15);
  const [running,setRunning]=useState(false);
  const [paused,setPaused]=useState(false);
  const [seconds,setSeconds]=useState(0);
  const [sessionReps,setSessionReps]=useState(0);
  const [feedback,setFeedback]=useState("Position yourself in the frame");
  const [sound,setSound]=useState(true);
  const [countdown,setCountdown]=useState(null);
  const [targetMode,setTargetMode]=useState("reps");
  const [durationMinutes,setDurationMinutes]=useState(5);
  const [achievementPopup,setAchievementPopup]=useState([]);
  const [levelUp,setLevelUp]=useState(null);
  const bonusGranted=useRef(false);
  const previousLevel=useRef(save.level);
  const videoRef=useRef(null);
  const detector=useMemo(()=>createDetector(selected.id),[selected.id]);
  const {start,stop,cameraError}=useCamera(videoRef);
  const {pose,status}=usePoseEngine(videoRef,running&&!paused&&countdown===null);
  const challenge=dailyChallenge();
  const challengeValue=challengeProgress(save,challenge);

  useEffect(()=>{localStorage.setItem(STORE,JSON.stringify(save));},[save]);
  useEffect(()=>{setMuted(!sound);},[sound]);
  useEffect(()=>{
    if(save.level>previousLevel.current){
      setLevelUp(save.level);
      playTone("achievement");
      const id=setTimeout(()=>setLevelUp(null),3200);
      previousLevel.current=save.level;
      return()=>clearTimeout(id);
    }
    previousLevel.current=save.level;
  },[save.level]);
  useEffect(()=>{if(!running||paused||countdown!==null)return;const id=setInterval(()=>setSeconds(s=>s+1),1000);return()=>clearInterval(id);},[running,paused,countdown]);
  useEffect(()=>{
    if(countdown===null)return;
    if(countdown===0){const id=setTimeout(()=>setCountdown(null),650);return()=>clearTimeout(id);}
    playTone("countdown");
    const id=setTimeout(()=>setCountdown(value=>value<=1?0:value-1),1000);
    return()=>clearTimeout(id);
  },[countdown]);
  useEffect(()=>{
    if(targetMode!=="time"||!running||paused||countdown!==null||seconds<durationMinutes*60)return;
    finish();
  },[seconds,targetMode,running,paused,countdown,durationMinutes]);
  useEffect(()=>{if(page!=="workout"){stop();setRunning(false);setPaused(false);setCountdown(null);}},[page,stop]);
  useEffect(()=>{
    if(!running||paused||countdown!==null||!pose)return;
    const result=detector.tick(pose);
    setFeedback(result.feedback);
    if(result.reps>sessionReps){
      const diff=result.reps-sessionReps;setSessionReps(result.reps);playTone("rep");
      const targetReached=targetMode==="reps"&&sessionReps<target&&result.reps>=target;
      const bonus=targetReached&&!bonusGranted.current?50:0;
      const streakBonus=(Math.floor(result.reps/5)-Math.floor(sessionReps/5))*10;
      if(bonus)bonusGranted.current=true;
      setSave(s=>{const xp=s.xp+diff*selected.xp+streakBonus+bonus;return {...s,xp,level:levelFor(xp),totalReps:s.totalReps+diff,exerciseTotals:{...s.exerciseTotals,[selected.id]:(s.exerciseTotals?.[selected.id]||0)+diff},best:{...s.best,[selected.id]:Math.max(s.best[selected.id]||0,result.reps)}};});
      if(bonus){setFeedback("TARGET COMPLETE! +50 BONUS XP");playTone("xp");}
      else if(streakBonus){setFeedback("5-REP STREAK! +10 FULL-RANGE XP");playTone("xp");}
    }
  },[pose,running,paused,countdown,detector,sessionReps,selected,targetMode,target]);
  const startWorkout=async()=>{
    detector.reset();setSessionReps(0);setSeconds(0);setPaused(false);setCountdown(null);bonusGranted.current=false;
    // Mount the workout video element before attaching the webcam stream to it.
    setPage("workout");
    await new Promise(resolve => requestAnimationFrame(() => resolve()));
    const ready=await start();
    if(!ready){setRunning(false);return;}
    setRunning(true);
    setCountdown(3);
  };
  const finish=()=>{
    stop();setRunning(false);setPaused(false);
    setCountdown(null);
    if(sessionReps>0){
      const date=new Date(),dateKey=localDateKey(date);
      const yesterday=new Date(date);yesterday.setDate(yesterday.getDate()-1);
      const nextStreak=save.lastWorkoutDate===dateKey?save.streak:save.lastWorkoutDate===localDateKey(yesterday)?save.streak+1:1;
      const xpEarned=sessionXp(sessionReps,selected,bonusGranted.current?50:0);
      const entry={exercise:selected.name,exerciseId:selected.id,reps:sessionReps,seconds,xp:xpEarned,date:date.toISOString(),dateKey};
      const next={...save,workouts:save.workouts+1,totalReps:save.totalReps,streak:nextStreak,lastWorkoutDate:dateKey,history:[entry,...save.history].slice(0,100)};
      const unlocked=collectAchievements(next);
      next.achievements=[...save.achievements,...unlocked.map(item=>item.id)];
      setSave(next);
      setAchievementPopup(unlocked);
      if(unlocked.length)playTone("achievement");
      else playTone("finish");
    }
    setPage("result");
  };
  const mmss=`${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;
  const nav=[["home","Home",Home],["arena","Play Arena",Gamepad2],["exercises","Exercises",Dumbbell],["progress","My Progress",Activity],["leaderboard","Leaderboard",Medal]];
  const pick=(ex)=>{setSelected(ex);setTarget(ex.target);setTargetMode("reps");setPage("setup");};
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Activity size={23}/></div><div>POSEFIT<span>ARENA</span></div></div>
      <div className="side-label hidden md:block">MAIN MENU</div>
      {nav.map(([id,label,Icon])=><button key={id} className={`nav-item ${page===id?"active":""}`} onClick={()=>setPage(id)}><Icon size={18}/>{label}</button>)}
      <div className="sidebar-bottom"><div className="mini-profile"><div className="avatar">⚡</div><div><b>ARENA PLAYER</b><small>LEVEL {save.level}</small></div></div><div className="side-note">MOVE YOUR BODY.<br/>LEVEL UP YOUR GAME.</div></div>
    </aside>
    <main className="main-content">
      {levelUp&&<motion.div className="level-up-toast" initial={{opacity:0,y:-16,scale:.9}} animate={{opacity:1,y:0,scale:1}}><Star size={18}/> LEVEL UP! YOU REACHED LEVEL {levelUp}</motion.div>}
      <header className="topbar"><div><span className="eyebrow">YOUR FITNESS UNIVERSE</span><h2>{page==="home"?"Welcome back, Player":page==="arena"?"Choose your challenge":page==="exercises"?"Exercise library":page==="setup"?"Mission briefing":page==="workout"?"Live arena":page==="result"?"Mission complete":page==="leaderboard"?"Arena leaderboard":"Your progress"}</h2></div><div className="top-stats"><button className="sound-toggle" aria-label={sound?"Mute sounds":"Enable sounds"} title={sound?"Mute sounds":"Enable sounds"} onClick={()=>setSound(v=>!v)}>{sound?<Volume2 size={17}/>:<VolumeX size={17}/>}</button><div><Flame size={16}/><b>{save.streak}</b><small>STREAK</small></div><div><ZapIcon/><b>{save.xp}</b><small>TOTAL XP</small></div></div></header>
      {page==="home"&&<HomePage save={save} setPage={setPage} pick={pick} challenge={challenge} challengeValue={challengeValue}/>}
      {page==="arena"&&<ArenaPage pick={pick} save={save}/>}
      {page==="exercises"&&<ArenaPage pick={pick} save={save}/>}
      {page==="setup"&&<section className="setup-layout"><div className="setup-card"><div className="exercise-emoji large">{selected.icon}</div><span className="eyebrow">{selected.category}</span><h1>{selected.name}</h1><p>{selected.description}</p><div className="detail-pills"><span>{selected.difficulty}</span><span>{selected.muscles}</span><span>+{selected.xp} XP / rep</span><span>BEST {save.best[selected.id]||0}</span><span>~{selected.calories} cal/min estimate</span></div><label className="field-label">WORKOUT GOAL</label><div className="mode-toggle"><button className={targetMode==="reps"?"selected":""} onClick={()=>setTargetMode("reps")}>Repetitions</button><button className={targetMode==="time"?"selected":""} onClick={()=>setTargetMode("time")}>Duration</button></div>{targetMode==="reps"?<div className="target-control"><button aria-label="Decrease target" onClick={()=>setTarget(v=>Math.max(1,v-1))}>−</button><strong>{target} reps</strong><button aria-label="Increase target" onClick={()=>setTarget(v=>Math.min(100,v+1))}>+</button></div>:<div className="target-control"><button aria-label="Decrease duration" onClick={()=>setDurationMinutes(v=>Math.max(1,v-1))}>−</button><strong>{durationMinutes} min</strong><button aria-label="Increase duration" onClick={()=>setDurationMinutes(v=>Math.min(60,v+1))}>+</button></div>}<button className="primary-btn wide" onClick={startWorkout}><Camera size={18}/> Open camera & enter arena</button><p className="privacy"><Shield size={14}/> Camera is processed locally in your browser. Video is not uploaded or stored.</p></div><div className="guide-card"><h3><CircleHelp size={18}/> Camera setup guide</h3><ul><li>Place your device steadily at about waist-to-chest height.</li><li>Stand far enough away to show the joints needed for this exercise.</li><li>Use bright, even lighting and keep your background clear.</li><li>Wear clothing that makes your movement easy to see.</li><li>Keep the camera stable and wait for the pose tracker to detect you.</li></ul><div className="guide-visual">🧍 <span>REQUIRED JOINTS VISIBLE BEFORE COUNTING</span></div></div></section>}
      {page==="workout"&&<section className="workout-page"><div className="workout-head"><div><span className="eyebrow">ACTIVE MISSION</span><h1>{selected.name}</h1></div><div className="live-pill"><i/> {status}</div></div><div className="workout-grid"><div className="camera-panel"><div className="camera-wrap">{!cameraError?<><video ref={videoRef} autoPlay muted playsInline/><PoseCanvas videoRef={videoRef} pose={pose}/>{countdown!==null&&<div className="countdown-overlay"><span>{countdown===0?"GO!":countdown}</span><small>{countdown===0?"MOVE!":"GET READY"}</small></div>}</>:<div className="camera-error"><Camera size={36}/><b>Camera unavailable</b><span>{cameraError}</span><button className="secondary-btn" onClick={startWorkout}>Try again</button></div>}</div><div className="camera-footer"><span><span className="green-dot"/> {cameraError?"CAMERA OFF":"CAMERA FEED"}</span><span>{pose?`${pose.keypoints.filter(point=>point.score>=0.25).length} / 17 LANDMARKS VISIBLE`:"WAITING FOR BODY"}</span></div></div><div className="hud-panel"><div className="rep-label">{targetMode==="reps"?"REPETITIONS":"TARGET DURATION"}</div><div className="rep-number">{targetMode==="reps"?<>{sessionReps}<small> / {target}</small></>:<>{mmss}<small> / {String(durationMinutes).padStart(2,"0")}:00</small></>}</div><div className="progress-track"><div style={{width:`${targetMode==="reps"?Math.min(100,sessionReps/target*100):Math.min(100,seconds/(durationMinutes*60)*100)}%`}}/></div><div className="hud-stats"><div><span>LEVEL</span><b>{save.level}</b></div><div><span>TIME</span><b>{mmss}</b></div><div><span>XP EARNED</span><b>+{sessionXp(sessionReps,selected,bonusGranted.current?50:0)}</b></div></div><div className="feedback-box"><Sparkles size={18}/><span>{countdown!==null?countdown===0?"GO!":`Starting in ${countdown}…`:feedback}</span></div><div className="hud-actions"><button className="secondary-btn" disabled={countdown!==null||!!cameraError} onClick={()=>setPaused(v=>!v)}><Pause size={16}/>{paused?"Resume":"Pause"}</button><button className="danger-btn" onClick={finish}><X size={16}/> Finish</button></div><p className="small-hint">Only complete detected movement cycles count. Required landmarks must be reliable. Footage stays on this device.</p></div></div></section>}
      {page==="result"&&<section className="result-page"><div className="celebration-confetti" aria-hidden="true">{Array.from({length:24},(_,index)=><i key={index} style={{left:`${(index*41+7)%100}%`,transform:`rotate(${index*31}deg)`,animationDelay:`${index*-.12}s`}}/>)}</div><div className="result-orb">🏆</div><span className="eyebrow">ARENA CLEAR</span><h1>MISSION COMPLETE</h1><p>Every rep is progress. Nice work, Player.</p><div className="result-stats"><div><b>{sessionReps}</b><span>REPS</span></div><div><b>{mmss}</b><span>TIME</span></div><div><b>+{sessionXp(sessionReps,selected,bonusGranted.current?50:0)}</b><span>XP EARNED</span></div></div><div className="victory-level"><div><b>LEVEL {save.level}</b><span>{xpIn(save.xp)} / 250 XP TO NEXT LEVEL</span></div><div className="progress-track"><div style={{width:`${xpIn(save.xp)/250*100}%`}}/></div></div>{achievementPopup.length>0&&<div className="unlock-list"><b>ACHIEVEMENTS UNLOCKED</b>{achievementPopup.map(item=><span key={item.id}><Star size={15}/>{item.title}</span>)}</div>}<button className="primary-btn" onClick={startWorkout}><Gamepad2 size={17}/> Play again</button><button className="secondary-btn result-secondary" onClick={()=>setPage("arena")}>Choose another challenge <ChevronRight size={17}/></button><button className="text-btn" onClick={()=>setPage("home")}>Back to dashboard</button></section>}
      {page==="progress"&&<ProgressPage save={save}/>}
      {page==="leaderboard"&&<LeaderboardPage save={save}/>}
    </main>
  </div>;
}
function ZapIcon(){return <Sparkles size={16}/>}
function HomePage({save,setPage,pick,challenge,challengeValue}){
  return <><section className="hero-card"><div className="hero-copy"><span className="eyebrow">WELCOME TO THE ARENA</span><h1>TRAIN LIKE A PLAYER.<br/><em>LEVEL UP IN REAL LIFE.</em></h1><p>Your webcam becomes your controller. Move, complete challenges, and earn XP with every real rep.</p><button className="primary-btn" onClick={()=>setPage("arena")}><Gamepad2 size={18}/> ENTER THE ARENA <ChevronRight size={18}/></button></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-person">🏋️</div><div className="float-tag tag-top">+ XP BOOST</div><div className="float-tag tag-bottom">MOVE DETECTED ✓</div></div></section>
  <section className="stats-grid"><Stat icon={Trophy} label="TOTAL XP" value={save.xp}/><Stat icon={Award} label="PLAYER LEVEL" value={save.level}/><Stat icon={Dumbbell} label="TOTAL REPS" value={save.totalReps}/><Stat icon={Flame} label="WORKOUTS" value={save.workouts}/></section>
  <section className="challenge-card"><div className="challenge-icon"><Target size={21}/></div><div className="challenge-copy"><span className="eyebrow">DAILY CHALLENGE</span><h3>{challenge.title}</h3><div className="progress-track"><div style={{width:`${Math.min(100,challengeValue/challenge.target*100)}%`}}/></div><small>{challengeValue} / {challenge.target} {challenge.id==="xp"?"XP":"reps"} today</small></div><button className="secondary-btn" onClick={()=>challenge.exerciseId?pick(exercises.find(ex=>ex.id===challenge.exerciseId)):setPage("arena")}>{challengeValue>=challenge.target?"Complete ✓":"Play"}</button></section>
  <section className="section-head"><div><span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h2>Featured challenges</h2></div><button className="text-btn" onClick={()=>setPage("arena")}>View all <ChevronRight size={16}/></button></section>
  <div className="featured-grid">{exercises.slice(0,3).map(ex=><ExerciseCard key={ex.id} ex={ex} best={save.best[ex.id]||0} onClick={()=>pick(ex)}/>)}</div>
  <section className="level-card"><div className="level-icon">⚡</div><div className="level-copy"><b>LEVEL {save.level} PLAYER</b><span>{xpIn(save.xp)} / 250 XP TO NEXT LEVEL</span><div className="progress-track"><div style={{width:`${xpIn(save.xp)/250*100}%`}}/></div></div><strong>{250-xpIn(save.xp)} XP <small>TO NEXT LEVEL</small></strong></section></>;
}
function xpIn(x){return x%250}
function Stat({icon:Icon,label,value}){return <div className="stat-card"><div className="stat-icon"><Icon size={19}/></div><span>{label}</span><b>{value}</b></div>}
function ArenaPage({pick,save}){return <><div className="arena-intro"><span className="eyebrow">SELECT YOUR TRAINING MODE</span><h1>Choose your <em>challenge.</em></h1><p>Pick an exercise, set your target, and let the camera track your movement. Calorie figures are estimates.</p></div><div className="exercise-grid">{exercises.map(ex=><ExerciseCard key={ex.id} ex={ex} best={save.best[ex.id]||0} onClick={()=>pick(ex)}/>)}</div></>}
function ExerciseCard({ex,onClick,best=0}){return <motion.button whileHover={{y:-5}} className="exercise-card" onClick={onClick}><div className="exercise-card-top"><div className="exercise-emoji">{ex.icon}</div><span className="difficulty">{ex.difficulty}</span></div><span className="eyebrow">{ex.category}</span><h3>{ex.name}</h3><p>{ex.description}</p><div className="exercise-meta"><span>~{ex.calories} cal/min estimate</span><span>BEST {best}</span></div><div className="card-bottom"><span>+{ex.xp} XP / REP</span><span className="arrow-circle"><ChevronRight size={17}/></span></div></motion.button>}
function ProgressPage({save}){
  const recent=save.history.slice(0,7).reverse(),max=Math.max(1,...recent.map(item=>item.reps));
  return <><div className="arena-intro"><span className="eyebrow">PLAYER ANALYTICS</span><h1>Your <em>progress.</em></h1><p>Every session adds up. Keep showing up.</p></div><section className="stats-grid"><Stat icon={Trophy} label="TOTAL XP" value={save.xp}/><Stat icon={Award} label="LEVEL" value={save.level}/><Stat icon={Dumbbell} label="TOTAL REPS" value={save.totalReps}/><Stat icon={Flame} label="CURRENT STREAK" value={`${save.streak} days`}/></section><section className="history-card"><h3><Activity size={18}/> Recent workout volume</h3>{recent.length?<div className="chart-bars">{recent.map((item,index)=><div className="chart-column" key={`${item.date}-${index}`}><div className="chart-bar" style={{height:`${Math.max(8,item.reps/max*100)}%`}} title={`${item.reps} reps`}/><b>{item.reps}</b><small>{new Date(item.date).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</small></div>)}</div>:<div className="empty-state">Complete workouts to chart your activity.</div>}</section><section className="progress-columns"><div className="history-card"><h3><Dumbbell size={18}/> Exercise records</h3>{exercises.map(ex=><div className="record-row" key={ex.id}><span>{ex.icon} {ex.name}</span><b>{totalFor(save,ex.id)} reps</b><small>BEST {save.best[ex.id]||0}</small></div>)}</div><div className="history-card"><h3><Medal size={18}/> Achievements</h3><div className="achievement-grid">{achievements.map(item=>{const earned=save.achievements.includes(item.id);return <div className={`achievement ${earned?"earned":""}`} key={item.id}><Star size={16}/><b>{item.title}</b><small>{item.detail}</small></div>;})}</div></div></section><section className="history-card"><h3><Activity size={18}/> Workout history</h3>{save.history.length?save.history.map((h,i)=><div className="history-row" key={`${h.date}-${i}`}><div className="history-icon">⚡</div><div><b>{h.exercise}</b><small>{new Date(h.date).toLocaleString()}</small></div><strong>{h.reps} reps</strong><span>{Math.floor(h.seconds/60)}:{String(h.seconds%60).padStart(2,"0")}</span></div>):<div className="empty-state">No workouts yet. Enter the Arena to complete your first challenge.</div>}</section></>;
}
function LeaderboardPage({save}){
  const players=[
    {name:"NovaRunner",level:12,xp:2840,reps:1260,avatar:"🌌"},
    {name:"PixelPulse",level:9,xp:2150,reps:940,avatar:"⚡"},
    {name:"CyberCore",level:7,xp:1630,reps:710,avatar:"🦾"},
    {name:"NeonStride",level:5,xp:1180,reps:505,avatar:"🚀"},
    {name:"DemoAthlete",level:3,xp:640,reps:280,avatar:"🎮"},
    {name:"YOU · LOCAL",level:save.level,xp:save.xp,reps:save.totalReps,avatar:"👤",local:true}
  ].sort((a,b)=>b.xp-a.xp);
  return <><div className="arena-intro"><span className="eyebrow">GLOBAL RANKINGS</span><h1>Climb the <em>leaderboard.</em></h1><p>Demo profiles are sample data. Your score comes from this browser's saved workouts.</p></div><section className="leaderboard-card"><div className="leaderboard-head"><span>RANK / PLAYER</span><span>LEVEL</span><span>TOTAL XP</span><span>REPS</span></div>{players.map((player,index)=><div className={`leaderboard-row ${player.local?"local-player":""}`} key={player.name}><b className="rank">#{index+1}</b><div className="player-cell"><span className="player-avatar">{player.avatar}</span><strong>{player.name}</strong>{player.local&&<small>THIS DEVICE</small>}</div><span>LVL {player.level}</span><b className="leader-xp">{player.xp.toLocaleString()}</b><span>{player.reps.toLocaleString()}</span></div>)}</section></>;
}
export default App;
