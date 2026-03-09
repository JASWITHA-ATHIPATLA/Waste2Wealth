import { useState, useRef, useEffect, useCallback } from "react";

/* ═══════════════════════════════════════════════════════
   LANGUAGE CONFIG
═══════════════════════════════════════════════════════ */
const LANGS = [
  { code:"hi-IN", label:"हिंदी",    name:"Hindi"     },
  { code:"ta-IN", label:"தமிழ்",    name:"Tamil"     },
  { code:"te-IN", label:"తెలుగు",   name:"Telugu"    },
  { code:"kn-IN", label:"ಕನ್ನಡ",    name:"Kannada"   },
  { code:"ml-IN", label:"മലയാളം",   name:"Malayalam" },
  { code:"en-IN", label:"English",  name:"English"   },
];

const GREETINGS = {
  "hi-IN":"Waste2Wealth में आपका स्वागत है! कपड़े की फोटो अपलोड करें, बोलें — AI डिज़ाइन और तरीका बताएगा।",
  "ta-IN":"Waste2Wealth-ல் வரவேற்கிறோம்! துணி படம் ஏற்றுங்கள், பேசுங்கள் — AI வடிவமைப்பு தரும்.",
  "te-IN":"Waste2Wealth కి స్వాగతం! బట్ట ఫోటో అప్‌లోడ్ చేయండి, మాట్లాడండి — AI డిజైన్ ఇస్తుంది.",
  "kn-IN":"Waste2Wealth ಗೆ ಸ್ವಾಗತ! ಬಟ್ಟೆ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ, ಮಾತಾಡಿ — AI ವಿನ್ಯಾಸ ನೀಡುತ್ತದೆ.",
  "ml-IN":"Waste2Wealth-ൽ സ്വാഗതം! തുണി ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യൂ, സംസാരിക്കൂ — AI ഡിസൈൻ തരും.",
  "en-IN":"Welcome to Waste2Wealth! Upload your fabric photo, speak your idea — AI will design it and show you how to make it!",
};

/* ═══════════════════════════════════════════════════════
   TTS HOOK
═══════════════════════════════════════════════════════ */
function useTTS(lang) {
  const [speaking, setSpeaking] = useState(false);
  const utterRef = useRef(null);

  const speak = useCallback((text) => {
    if (!("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; u.rate = 0.85; u.pitch = 1.05; u.volume = 1;
    u.onstart = () => setSpeaking(true);
    u.onend   = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    utterRef.current = u;
    window.speechSynthesis.speak(u);
  }, [lang]);

  const stop = useCallback(() => {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  return { speak, stop, speaking };
}

/* ═══════════════════════════════════════════════════════
   STT HOOK
═══════════════════════════════════════════════════════ */
function useMic(lang) {
  const [listening, setListening]   = useState(false);
  const [interim,   setInterim]     = useState("");
  const recRef    = useRef(null);
  const cbRef     = useRef(null);
  const langRef   = useRef(lang);
  useEffect(() => { langRef.current = lang; }, [lang]);

  const supported = typeof window !== "undefined" &&
    !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  const start = useCallback((onFinal) => {
    if (!supported) return;
    cbRef.current = onFinal;
    try { recRef.current?.stop(); } catch(e) {}
    const SR  = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = langRef.current;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let fin = "", itr = "";
      for (let i = 0; i < e.results.length; i++)
        e.results[i].isFinal ? fin += e.results[i][0].transcript + " " : itr += e.results[i][0].transcript;
      setInterim(itr);
      if (fin.trim()) { setInterim(""); cbRef.current?.(fin.trim()); }
    };
    rec.onend   = () => { setListening(false); setInterim(""); };
    rec.onerror = () => { setListening(false); setInterim(""); };
    recRef.current = rec;
    setInterim(""); setListening(true);
    try { rec.start(); } catch(e) { setListening(false); }
  }, [supported]);

  const stop = useCallback(() => {
    try { recRef.current?.stop(); } catch(e) {}
    setListening(false); setInterim("");
  }, []);

  return { start, stop, listening, supported, interim };
}

/* ═══════════════════════════════════════════════════════
   SPEAK BUTTON  — universal TTS trigger
═══════════════════════════════════════════════════════ */
function SpeakBtn({ text, lang, size = "md", style: s = {} }) {
  const { speak, stop, speaking } = useTTS(lang);
  const dim = size === "sm" ? 30 : size === "lg" ? 54 : 40;
  const fnt = size === "sm" ? 12 : size === "lg" ? 22 : 16;
  return (
    <button
      title={speaking ? "Stop" : "Read aloud"}
      onClick={e => { e.stopPropagation(); speaking ? stop() : speak(text); }}
      style={{
        width: dim, height: dim, borderRadius: "50%", border: "none",
        cursor: "pointer", flexShrink: 0, fontSize: fnt,
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "all .25s",
        background: speaking
          ? "linear-gradient(135deg,#C65D00,#8B3A0C)"
          : "rgba(198,93,0,.13)",
        color: speaking ? "#fff" : "#C65D00",
        boxShadow: speaking
          ? "0 0 0 6px rgba(198,93,0,.22),0 4px 14px rgba(198,93,0,.4)"
          : "0 1px 4px rgba(0,0,0,.08)",
        animation: speaking ? "speakPulse 1.3s ease-in-out infinite" : "none",
        ...s,
      }}>
      {speaking ? "⏹" : "🔊"}
    </button>
  );
}

/* ═══════════════════════════════════════════════════════
   VOICE INPUT FIELD
═══════════════════════════════════════════════════════ */
function VoiceInput({ value, onChange, placeholder, lang, multiline = false, rows = 2, label }) {
  const { start, stop, listening, supported, interim } = useMic(lang);
  const onFinal = useCallback((t) => onChange(t), [onChange]);
  const display = listening ? ((value ? value + " " : "") + interim).trim() : value;

  return (
    <div style={{ marginBottom: 14 }}>
      {label && <label style={{ display:"block", fontSize:13, fontWeight:700, color:"#5D3A2A", marginBottom:5, fontFamily:"'DM Sans',sans-serif" }}>{label}</label>}
      <div style={{ position:"relative" }}>
        {multiline
          ? <textarea rows={rows} value={display}
              onChange={e => { if (!listening) onChange(e.target.value); }}
              placeholder={listening ? "🎤 Listening…" : placeholder}
              style={{ width:"100%", padding:"10px 48px 10px 14px", border:`2px solid ${listening?"#E53935":"#E8DDD5"}`, borderRadius:12, fontSize:14, fontFamily:"'DM Sans',sans-serif", outline:"none", background:listening?"#FFF5F5":"#FEFCFA", color:"#2C1810", resize:"vertical", lineHeight:1.6 }}/>
          : <input value={display}
              onChange={e => { if (!listening) onChange(e.target.value); }}
              placeholder={listening ? "🎤 Listening…" : placeholder}
              style={{ width:"100%", padding:"10px 48px 10px 14px", border:`2px solid ${listening?"#E53935":"#E8DDD5"}`, borderRadius:12, fontSize:14, fontFamily:"'DM Sans',sans-serif", outline:"none", background:listening?"#FFF5F5":"#FEFCFA", color:"#2C1810" }}/>
        }
        {supported && (
          <button onClick={e => { e.preventDefault(); listening ? stop() : start(onFinal); }}
            style={{ position:"absolute", right:8, top:"50%", transform:"translateY(-50%)", width:32, height:32, borderRadius:"50%", border:"none", cursor:"pointer",
              background: listening ? "linear-gradient(135deg,#E53935,#B71C1C)" : "linear-gradient(135deg,#E8F5E9,#C8E6C9)",
              color: listening ? "white" : "#2E7D32", fontSize:14,
              display:"flex", alignItems:"center", justifyContent:"center",
              animation: listening ? "micPulse 1s infinite" : "none" }}>
            {listening ? "⏹" : "🎤"}
          </button>
        )}
      </div>
      {listening && interim && <p style={{ fontSize:11, color:"#E53935", marginTop:3, fontFamily:"'DM Sans',sans-serif" }}>🔴 Hearing: "{interim}"</p>}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   FABRIC SVG RENDERER  — overlays AI design onto fabric shape
═══════════════════════════════════════════════════════ */
function FabricDesignSVG({ fabricType, designData, photoBase64 }) {
  const d = designData || {};
  const primary   = d.colorPrimary   || "#C65D00";
  const secondary = d.colorSecondary || "#D4A017";
  const accent    = d.colorAccent    || "#8B4513";
  const motif     = d.motif          || "floral";

  // Render decorative motif patterns
  const renderMotifs = () => {
    if (motif === "floral") return (
      <>
        {[[55,55],[145,55],[55,145],[145,145],[100,100]].map(([x,y],i)=>(
          <g key={i} transform={`translate(${x},${y})`}>
            {[0,60,120,180,240,300].map((a,j)=>(
              <ellipse key={j} cx={10*Math.cos(a*Math.PI/180)} cy={10*Math.sin(a*Math.PI/180)}
                rx="5" ry="3" fill={j%2===0?primary:secondary} opacity="0.75"
                transform={`rotate(${a})`}/>
            ))}
            <circle cx="0" cy="0" r="4" fill={accent} opacity="0.9"/>
          </g>
        ))}
      </>
    );
    if (motif === "geometric") return (
      <>
        {[40,80,120,160].map((x,i)=>[40,80,120,160].map((y,j)=>(
          <rect key={`${i}-${j}`} x={x-8} y={y-8} width="16" height="16"
            fill={(i+j)%2===0?primary:secondary} opacity="0.55" rx="2"
            transform={`rotate(45,${x},${y})`}/>
        )))}
        {[40,80,120,160].map((x,i)=>[40,80,120,160].map((y,j)=>(
          <circle key={`c${i}-${j}`} cx={x} cy={y} r="3"
            fill={(i+j)%2===0?secondary:accent} opacity="0.7"/>
        )))}
      </>
    );
    if (motif === "paisley") return (
      <>
        {[[60,60],[140,80],[70,140],[130,130],[100,95]].map(([x,y],i)=>(
          <g key={i} transform={`translate(${x},${y}) rotate(${i*72})`}>
            <path d="M0,-18 Q12,-10 8,5 Q4,18 0,14 Q-4,18 -8,5 Q-12,-10 0,-18Z"
              fill={i%2===0?primary:secondary} opacity="0.7"/>
            <circle cx="0" cy="-6" r="3" fill={accent} opacity="0.9"/>
          </g>
        ))}
      </>
    );
    if (motif === "stripes") return (
      <>
        {[0,1,2,3,4,5,6].map(i=>(
          <rect key={i} x="0" y={i*28} width="200" height="12"
            fill={i%2===0?primary:secondary} opacity="0.5"/>
        ))}
        {[0,1,2,3,4,5,6].map(i=>(
          <rect key={`v${i}`} x={i*28} y="0" width="6" height="200"
            fill={accent} opacity="0.2"/>
        ))}
      </>
    );
    if (motif === "dots") return (
      <>
        {[30,60,90,120,150,180].map((x,i)=>[30,60,90,120,150,180].map((y,j)=>(
          <circle key={`${i}-${j}`} cx={x+(j%2)*15} cy={y} r={(i+j)%3===0?7:4}
            fill={(i+j)%2===0?primary:secondary} opacity="0.65"/>
        )))}
      </>
    );
    if (motif === "border") return (
      <>
        <rect x="10" y="10" width="180" height="180" rx="8" fill="none" stroke={primary} strokeWidth="6" opacity="0.7"/>
        <rect x="20" y="20" width="160" height="160" rx="5" fill="none" stroke={secondary} strokeWidth="3" opacity="0.5"/>
        <rect x="28" y="28" width="144" height="144" rx="3" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.4"/>
        {[40,60,80,100,120,140,160].map(x=>(
          <circle key={x} cx={x} cy="13" r="3" fill={primary} opacity="0.7"/>
        ))}
        {[40,60,80,100,120,140,160].map(x=>(
          <circle key={x} cx={x} cy="187" r="3" fill={primary} opacity="0.7"/>
        ))}
        {[40,60,80,100,120,140,160].map(y=>(
          <circle key={y} cx="13" cy={y} r="3" fill={secondary} opacity="0.7"/>
        ))}
        {[40,60,80,100,120,140,160].map(y=>(
          <circle key={y} cx="187" cy={y} r="3" fill={secondary} opacity="0.7"/>
        ))}
      </>
    );
    // default: mandala
    return (
      <>
        {[0,30,60,90,120,150,180,210,240,270,300,330].map((a,i)=>(
          <g key={i} transform={`translate(100,100) rotate(${a})`}>
            <ellipse cx="0" cy="-45" rx="6" ry="14" fill={i%3===0?primary:i%3===1?secondary:accent} opacity="0.65"/>
            <circle cx="0" cy="-65" r="4" fill={secondary} opacity="0.7"/>
          </g>
        ))}
        {[20,35,50].map((r,i)=>(
          <circle key={i} cx="100" cy="100" r={r} fill="none" stroke={i%2===0?primary:secondary} strokeWidth="2" opacity="0.5"/>
        ))}
        <circle cx="100" cy="100" r="10" fill={accent} opacity="0.8"/>
        <circle cx="100" cy="100" r="5" fill={primary} opacity="1"/>
      </>
    );
  };

  // Fabric silhouette by type
  const renderFabric = () => {
    const ft = fabricType || "handkerchief";
    if (ft === "tshirt") return (
      <g>
        <path d="M60,30 L30,60 L50,70 L50,170 L150,170 L150,70 L170,60 L140,30 L120,50 Q100,60 80,50 Z"
          fill="#F5F0EA" stroke="#C8B8A8" strokeWidth="2"/>
        <path d="M60,30 L30,60 L50,70 L50,80 L35,75 L35,60 L55,38 Z" fill="#EDE8E0" stroke="#C8B8A8" strokeWidth="1.5"/>
        <path d="M140,30 L170,60 L165,75 L150,80 L150,70 L165,60 Z" fill="#EDE8E0" stroke="#C8B8A8" strokeWidth="1.5"/>
        <clipPath id="tshirt-clip">
          <path d="M60,30 L30,60 L50,70 L50,170 L150,170 L150,70 L170,60 L140,30 L120,50 Q100,60 80,50 Z"/>
        </clipPath>
        <g clipPath="url(#tshirt-clip)">{renderMotifs()}</g>
      </g>
    );
    if (ft === "saree") return (
      <g>
        <rect x="20" y="20" width="160" height="160" rx="4" fill="#F5F0EA" stroke="#C8B8A8" strokeWidth="2"/>
        <rect x="20" y="155" width="160" height="25" fill="#EDE0D0" stroke="#C8B8A8" strokeWidth="1.5"/>
        <clipPath id="saree-clip"><rect x="20" y="20" width="160" height="135"/></clipPath>
        <g clipPath="url(#saree-clip)">{renderMotifs()}</g>
        {/* pallu border */}
        <rect x="20" y="155" width="160" height="4" fill={primary} opacity="0.8"/>
        <rect x="20" y="176" width="160" height="4" fill={secondary} opacity="0.7"/>
      </g>
    );
    if (ft === "dupatta") return (
      <g>
        <rect x="15" y="55" width="170" height="90" rx="6" fill="#F5F0EA" stroke="#C8B8A8" strokeWidth="2"/>
        <rect x="15" y="55" width="170" height="10" fill="#EDE0D0" stroke="none"/>
        <rect x="15" y="135" width="170" height="10" fill="#EDE0D0" stroke="none"/>
        <clipPath id="dup-clip"><rect x="15" y="65" width="170" height="70"/></clipPath>
        <g clipPath="url(#dup-clip)">{renderMotifs()}</g>
        {/* fringe */}
        {[20,26,32,38,44,50,56,62,68,74,80,86,92,98,104,110,116,122,128,134,140,146,152,158,164,170,176].map(x=>(
          <line key={x} x1={x} y1="55" x2={x-2} y2="45" stroke={primary} strokeWidth="1.5" opacity="0.6"/>
        ))}
        {[20,26,32,38,44,50,56,62,68,74,80,86,92,98,104,110,116,122,128,134,140,146,152,158,164,170,176].map(x=>(
          <line key={x} x1={x} y1="145" x2={x-2} y2="155" stroke={primary} strokeWidth="1.5" opacity="0.6"/>
        ))}
      </g>
    );
    // Default: handkerchief — square with hemstitch
    return (
      <g>
        <rect x="15" y="15" width="170" height="170" rx="3" fill="#FDFAF6" stroke="#C8B8A8" strokeWidth="2"/>
        <rect x="22" y="22" width="156" height="156" rx="2" fill="none" stroke="#DDD0C0" strokeWidth="1" strokeDasharray="3,2"/>
        <clipPath id="hk-clip"><rect x="15" y="15" width="170" height="170"/></clipPath>
        <g clipPath="url(#hk-clip)">{renderMotifs()}</g>
        {/* corner detail */}
        {[[15,15],[185,15],[15,185],[185,185]].map(([cx,cy],i)=>(
          <circle key={i} cx={cx} cy={cy} r="4" fill={accent} opacity="0.7"/>
        ))}
      </g>
    );
  };

  return (
    <svg viewBox="0 0 200 200" style={{ width:"100%", height:"100%" }}>
      <defs>
        <filter id="fabric-shadow">
          <feDropShadow dx="2" dy="4" stdDeviation="4" floodOpacity="0.15"/>
        </filter>
      </defs>
      <g filter="url(#fabric-shadow)">
        {renderFabric()}
      </g>
      {/* Label */}
      {d.name && (
        <text x="100" y="196" textAnchor="middle"
          style={{ fontSize:"8px", fontFamily:"'DM Sans',sans-serif", fill:"#8B6355", fontWeight:700 }}>
          {d.name}
        </text>
      )}
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════
   PROCESS STEP CARD
═══════════════════════════════════════════════════════ */
function ProcessStep({ step, index, lang, color }) {
  const { speak, stop, speaking } = useTTS(lang);
  const text = `Step ${index + 1}: ${step.title}. ${step.detail}`;
  return (
    <div style={{
      display:"flex", gap:14, padding:"14px 16px",
      borderRadius:16, border:`2px solid ${speaking?"#C65D00":"#F0E8E0"}`,
      background: speaking ? "#FFFBF8" : "white",
      transition:"all .3s", marginBottom:12,
    }}>
      <div style={{
        width:40, height:40, borderRadius:12, flexShrink:0,
        background:`linear-gradient(135deg,${color},${color}BB)`,
        display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:18, color:"white", fontFamily:"'Sora',sans-serif", fontWeight:800,
      }}>{step.emoji || index+1}</div>
      <div style={{ flex:1 }}>
        <p style={{ fontFamily:"'Sora',sans-serif", fontSize:14, fontWeight:800, color:"#2C1810", marginBottom:3 }}>
          {step.title}
        </p>
        <p style={{ fontFamily:"'DM Sans',sans-serif", fontSize:13, color:"#5D3A2A", lineHeight:1.65 }}>
          {step.detail}
        </p>
        {step.tip && (
          <p style={{ fontFamily:"'DM Sans',sans-serif", fontSize:12, color:"#8B4513", marginTop:5,
            background:"#FFF3E0", borderRadius:8, padding:"4px 10px", display:"inline-block" }}>
            💡 {step.tip}
          </p>
        )}
      </div>
      <button
        onClick={() => speaking ? stop() : speak(text)}
        title={speaking?"Stop":"Read step aloud"}
        style={{
          width:34, height:34, borderRadius:"50%", border:"none", cursor:"pointer", flexShrink:0,
          background: speaking ? "linear-gradient(135deg,#C65D00,#8B3A0C)" : "rgba(198,93,0,.1)",
          color: speaking ? "white" : "#C65D00", fontSize:14,
          display:"flex", alignItems:"center", justifyContent:"center",
          animation: speaking ? "speakPulse 1.3s ease-in-out infinite" : "none",
        }}>
        {speaking?"⏹":"🔊"}
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   DESIGN RESULT CARD
═══════════════════════════════════════════════════════ */
function DesignResultCard({ design, fabricType, lang, onSell, onAddToCart }) {
  const { speak, stop, speaking } = useTTS(lang);
  const [tab, setTab] = useState("design"); // "design" | "process"

  const fullText = design.name + ". " + design.description +
    ". Price: " + design.price + " rupees." +
    (design.process?.length ? " Process: " + design.process.map((s,i)=>`Step ${i+1}: ${s.title}. ${s.detail}`).join(". ") : "");

  return (
    <div style={{
      background:"white", borderRadius:24, overflow:"hidden",
      boxShadow:"0 8px 36px rgba(44,24,16,.12)", border:"2px solid #F0E8E0",
      transition:"all .35s",
    }}>
      {/* Header */}
      <div style={{
        background:`linear-gradient(145deg,${design.colorPrimary}22,${design.colorSecondary}44)`,
        padding:"20px 20px 0", display:"flex", alignItems:"flex-start", gap:16,
      }}>
        <div style={{ width:160, height:160, flexShrink:0 }}>
          <FabricDesignSVG fabricType={fabricType} designData={design}/>
        </div>
        <div style={{ flex:1, paddingTop:8 }}>
          <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between" }}>
            <h3 style={{ fontFamily:"'Sora',sans-serif", fontSize:17, fontWeight:800, color:"#2C1810", lineHeight:1.3, flex:1 }}>
              {design.name}
            </h3>
            <SpeakBtn text={fullText} lang={lang} size="md" style={{ marginLeft:8 }}/>
          </div>
          <p style={{ fontFamily:"'DM Sans',sans-serif", fontSize:13, color:"#7D5548", lineHeight:1.6, marginTop:6, marginBottom:10 }}>
            {design.description}
          </p>
          <div style={{ display:"flex", gap:7, flexWrap:"wrap", marginBottom:12 }}>
            <span style={{ background:"#FFF3E0",color:"#C65D00",borderRadius:20,padding:"3px 11px",fontSize:11,fontWeight:700,fontFamily:"'DM Sans',sans-serif" }}>💰 ₹{design.price}</span>
            <span style={{ background:"#E8F5E9",color:"#2E7D32",borderRadius:20,padding:"3px 11px",fontSize:11,fontWeight:700,fontFamily:"'DM Sans',sans-serif" }}>⚡ {design.difficulty}</span>
            <span style={{ background:"#E3F2FD",color:"#1565C0",borderRadius:20,padding:"3px 11px",fontSize:11,fontWeight:700,fontFamily:"'DM Sans',sans-serif" }}>⏱ {design.time}</span>
          </div>
          {/* Materials */}
          {design.materials && (
            <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
              {design.materials.slice(0,4).map((m,i)=>(
                <span key={i} style={{ background:"#F0E8E0",color:"#8B4513",borderRadius:10,padding:"2px 9px",fontSize:10,fontWeight:600,fontFamily:"'DM Sans',sans-serif" }}>🧵 {m}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tab switcher */}
      <div style={{ display:"flex", borderBottom:"2px solid #F0E8E0" }}>
        {[
          { id:"design",  label:"🎨 Design View" },
          { id:"process", label:"🛠 Step-by-Step Process" },
        ].map(tb=>(
          <button key={tb.id} onClick={()=>setTab(tb.id)}
            style={{
              flex:1, padding:"11px 8px", border:"none", cursor:"pointer",
              fontFamily:"'DM Sans',sans-serif", fontSize:13, fontWeight:700,
              background: tab===tb.id ? "white" : "#FAFAF8",
              color: tab===tb.id ? "#C65D00" : "#8B6355",
              borderBottom: tab===tb.id ? "2px solid #C65D00" : "none",
              transition:"all .2s",
            }}>
            {tb.label}
          </button>
        ))}
      </div>

      {/* Design tab */}
      {tab === "design" && (
        <div style={{ padding:"16px 20px" }}>
          {design.designDetails && (
            <div style={{ background:"linear-gradient(135deg,#FFF8F0,#FFF3E0)", borderRadius:14, padding:"12px 16px", marginBottom:14, border:"1px solid #FFD4A0" }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                <span style={{ fontFamily:"'DM Sans',sans-serif", fontSize:12, fontWeight:700, color:"#8B4513" }}>🎨 Design Details</span>
                <SpeakBtn text={design.designDetails} lang={lang} size="sm"/>
              </div>
              <p style={{ fontFamily:"'DM Sans',sans-serif", fontSize:13, color:"#5D3A2A", lineHeight:1.65 }}>{design.designDetails}</p>
            </div>
          )}
          {design.colorStory && (
            <div style={{ background:"#F0F4FF", borderRadius:14, padding:"12px 16px", marginBottom:14, border:"1px solid #C5CAE9" }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                <span style={{ fontFamily:"'DM Sans',sans-serif", fontSize:12, fontWeight:700, color:"#3949AB" }}>🌈 Colour Story</span>
                <SpeakBtn text={design.colorStory} lang={lang} size="sm"/>
              </div>
              <p style={{ fontFamily:"'DM Sans',sans-serif", fontSize:13, color:"#3A3A6A", lineHeight:1.65 }}>{design.colorStory}</p>
              <div style={{ display:"flex", gap:8, marginTop:8 }}>
                {[design.colorPrimary, design.colorSecondary, design.colorAccent].filter(Boolean).map((c,i)=>(
                  <div key={i} style={{ width:28, height:28, borderRadius:"50%", background:c, boxShadow:"0 2px 8px rgba(0,0,0,.2)", border:"2px solid white" }}/>
                ))}
              </div>
            </div>
          )}
          <div style={{ display:"flex", gap:10 }}>
            <button onClick={onSell}
              style={{ flex:1, background:"linear-gradient(135deg,#C65D00,#8B4513)", color:"white", border:"none", borderRadius:14, padding:"11px", fontSize:13, fontWeight:700, cursor:"pointer", fontFamily:"'DM Sans',sans-serif" }}>
              💰 Sell This Design
            </button>
            <button onClick={onAddToCart}
              style={{ flex:1, background:"#F0F9F0", color:"#228B22", border:"2px solid #A5D6A7", borderRadius:14, padding:"11px", fontSize:13, fontWeight:700, cursor:"pointer", fontFamily:"'DM Sans',sans-serif" }}>
              🛒 Add to Cart
            </button>
          </div>
        </div>
      )}

      {/* Process tab */}
      {tab === "process" && (
        <div style={{ padding:"16px 20px" }}>
          {design.process && design.process.length > 0 ? (
            <>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}>
                <p style={{ fontFamily:"'Sora',sans-serif", fontSize:14, fontWeight:800, color:"#2C1810", flex:1 }}>
                  Complete Making Process ({design.process.length} steps)
                </p>
                <SpeakBtn
                  text={"Complete process. " + design.process.map((s,i)=>`Step ${i+1}: ${s.title}. ${s.detail}`).join(". ")}
                  lang={lang} size="md"/>
              </div>
              {design.process.map((step, i) => (
                <ProcessStep key={i} step={step} index={i} lang={lang} color={design.colorPrimary||"#C65D00"}/>
              ))}
              {design.sellingTip && (
                <div style={{ background:"linear-gradient(135deg,#E8F5E9,#F1F8E9)", borderRadius:14, padding:"12px 16px", border:"1px solid #C8E6C9", marginTop:8 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                    <span style={{ fontFamily:"'DM Sans',sans-serif", fontSize:13, fontWeight:700, color:"#2E7D32" }}>💚 Selling Tip</span>
                    <SpeakBtn text={design.sellingTip} lang={lang} size="sm"/>
                  </div>
                  <p style={{ fontFamily:"'DM Sans',sans-serif", fontSize:13, color:"#2C4A2E", lineHeight:1.6 }}>{design.sellingTip}</p>
                </div>
              )}
            </>
          ) : (
            <p style={{ fontFamily:"'DM Sans',sans-serif", fontSize:14, color:"#8B6355", textAlign:"center", padding:20 }}>
              No process steps available. Try generating again.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   CLAUDE API
═══════════════════════════════════════════════════════ */
async function callClaude(messages, system, maxTokens = 1400) {
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:maxTokens, system, messages }),
    });
    const d = await r.json();
    return d.content?.map(c => c.text || "").join("") || "";
  } catch(e) { return ""; }
}

/* ═══════════════════════════════════════════════════════
   INITIAL MARKETPLACE PRODUCTS
═══════════════════════════════════════════════════════ */
const INIT_PRODUCTS = [
  { id:1, name:"Floral Handkerchief Set", seller:"Meena Devi, Tamil Nadu", price:220, original:300, emoji:"🌸", badge:"Best Seller", color:"#E91E8C", description:"Hand-embroidered floral design. Set of 3.", rating:4.9, reviews:34 },
  { id:2, name:"Block Print Cotton Tote", seller:"Rani Weaves, West Bengal", price:380, original:500, emoji:"👜", badge:"Trending", color:"#8B7355", description:"Natural dye block-print jute tote bag.", rating:4.8, reviews:28 },
  { id:3, name:"Kalamkari Dupatta", seller:"Savitha Crafts, Karnataka", price:650, original:850, emoji:"🧣", badge:"Artisan Pick", color:"#C65D00", description:"Hand-painted kalamkari dupatta, cotton.", rating:4.7, reviews:19 },
  { id:4, name:"Tie-dye Saree", seller:"Tribal Craft, Jharkhand", price:1200, original:1600, emoji:"🥻", badge:"Handcrafted", color:"#9C27B0", description:"Traditional tie-dye saree in cotton.", rating:4.6, reviews:42 },
  { id:5, name:"Embroidered Cushion Cover", seller:"Lakshmi SHG, Kerala", price:320, original:420, emoji:"🪡", badge:"NGO Verified", color:"#228B22", description:"Coconut-fiber embroidered cushion cover.", rating:4.8, reviews:15 },
  { id:6, name:"Batik Print Stole", seller:"Kamla Arts, Rajasthan", price:480, original:620, emoji:"🧕", badge:"Festival Pick", color:"#D4A017", description:"Wax-resist batik printed pure cotton stole.", rating:4.9, reviews:61 },
];

const FABRIC_TYPES = [
  { id:"handkerchief", label:"🤧 Handkerchief", hint:"25×25 cm, cotton square" },
  { id:"tshirt",       label:"👕 T-Shirt",        hint:"cotton/polyester fabric" },
  { id:"saree",        label:"🥻 Saree",           hint:"cotton / silk saree" },
  { id:"dupatta",      label:"🧣 Dupatta",         hint:"stole / dupatta / scarf" },
  { id:"other",        label:"🧵 Other Fabric",    hint:"any cloth item" },
];

/* ═══════════════════════════════════════════════════════
   CHAT MIC BUTTON — proper component (hooks rules safe)
═══════════════════════════════════════════════════════ */
function ChatMicBtn({ lang, onResult }) {
  const { start, stop, listening, supported } = useMic(lang);
  if (!supported) return null;
  return (
    <button
      onClick={() => listening ? stop() : start(txt => onResult(txt))}
      style={{
        width:52, height:52, borderRadius:"50%", border:"none", cursor:"pointer",
        fontSize:22, display:"flex", alignItems:"center", justifyContent:"center",
        background: listening
          ? "linear-gradient(135deg,#E53935,#B71C1C)"
          : "linear-gradient(135deg,#C65D00,#8B4513)",
        color:"white", flexShrink:0,
        animation: listening ? "micPulse 1s infinite" : "none",
        boxShadow: listening
          ? "0 0 0 6px rgba(229,57,53,.25),0 4px 14px rgba(229,57,53,.4)"
          : "0 4px 14px rgba(198,93,0,.4)",
      }}>
      {listening ? "⏹" : "🎤"}
    </button>
  );
}

/* ═══════════════════════════════════════════════════════
   MAIN APP
═══════════════════════════════════════════════════════ */
export default function App() {
  const [lang,     setLang]     = useState("en-IN");
  const [page,     setPage]     = useState("home");
  const [notif,    setNotif]    = useState("");
  const [cart,     setCart]     = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [products, setProducts] = useState(INIT_PRODUCTS);
  const { speak, stop, speaking: globalSpeaking } = useTTS(lang);

  /* ── Design Studio state ── */
  const [fabricImg,     setFabricImg]     = useState(null);
  const [fabricType,    setFabricType]    = useState("handkerchief");
  const [voiceIdea,     setVoiceIdea]     = useState("");
  const [designs,       setDesigns]       = useState(null);
  const [aiReply,       setAiReply]       = useState("");
  const [genLoading,    setGenLoading]    = useState(false);

  /* ── Sell state ── */
  const [sellForm,   setSellForm]   = useState({ name:"", material:"", price:"", seller:"", desc:"" });
  const [sellImg,    setSellImg]    = useState(null);
  const [sellAI,     setSellAI]     = useState(null);
  const [sellLoad,   setSellLoad]   = useState(false);
  const [sellStep,   setSellStep]   = useState(1);

  /* ── Chat ── */
  const [chatMsgs,  setChatMsgs]  = useState([{ role:"assistant", text: GREETINGS["en-IN"] }]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoad,  setChatLoad]  = useState(false);
  const chatEnd = useRef(null);

  const { start: micStart, stop: micStop, listening, interim, supported: micOK } = useMic(lang);

  useEffect(() => { setChatMsgs([{ role:"assistant", text:GREETINGS[lang] }]); }, [lang]);
  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior:"smooth" }); }, [chatMsgs]);

  const toast = (msg, dur=3000) => { setNotif(msg); setTimeout(()=>setNotif(""), dur); };
  const fileToB64 = f => new Promise((res,rej) => { const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(f); });
  const addToCart = p => { setCart(c=>[...c,p]); toast(`✅ ${p.name} added to cart!`); };

  /* ── GENERATE FABRIC DESIGNS ── */
  const generateDesigns = async () => {
    if (!voiceIdea.trim() && !fabricImg) {
      toast("Please speak or describe your design idea first!"); return;
    }
    setGenLoading(true); setDesigns(null); setAiReply("");

    const langName = LANGS.find(l=>l.code===lang)?.name || "English";
    const ft = FABRIC_TYPES.find(f=>f.id===fabricType)?.label || "fabric";

    const system = `You are an expert Indian textile designer and craft teacher helping rural women artisans.
A woman has ${fabricImg?"uploaded a photo of her "+ft+" and ":""} described her design idea: "${voiceIdea || "create a beautiful traditional design"}".
Generate exactly 3 distinct fabric design concepts for her ${ft}.

RESPOND IN ${langName} for "voiceReply" (warm, 30 words max, encouraging).

Return ONLY pure JSON (no markdown) with this exact structure:
{
  "voiceReply": "...",
  "designs": [
    {
      "name": "design name in ${langName}",
      "description": "2 sentence description in ${langName}",
      "fabricType": "${fabricType}",
      "motif": one of: "floral","geometric","paisley","stripes","dots","border","mandala",
      "colorPrimary": "#hexcolor",
      "colorSecondary": "#hexcolor",
      "colorAccent": "#hexcolor",
      "colorStory": "1 sentence about color choice in ${langName}",
      "designDetails": "2 sentences describing visual design in ${langName}",
      "difficulty": "Easy" or "Medium" or "Advanced",
      "time": "e.g. 2-3 hrs",
      "price": "selling price in rupees as number string e.g. 350",
      "materials": ["item1","item2","item3","item4"],
      "process": [
        {"emoji":"🧵","title":"step title in ${langName}","detail":"2-sentence instruction in ${langName}","tip":"optional 1 short tip in ${langName}"},
        ... 5 to 7 steps total
      ],
      "sellingTip": "1 sentence selling tip in ${langName}"
    }
  ]
}`;

    let msgs;
    if (fabricImg) {
      msgs = [{ role:"user", content:[
        { type:"image", source:{ type:"base64", media_type:"image/jpeg", data: fabricImg.split(",")[1] }},
        { type:"text", text:`I have this ${ft}. My design idea: "${voiceIdea || "make it beautiful with traditional Indian design"}". Please generate 3 design concepts with complete making process.` }
      ]}];
    } else {
      msgs = [{ role:"user", content:`I want to design a ${ft}. My idea: "${voiceIdea}". Generate 3 design concepts with full making process.` }];
    }

    const raw = await callClaude(msgs, system, 1800);
    try {
      const clean = raw.replace(/```json|```/g,"").trim();
      const parsed = JSON.parse(clean);
      setDesigns(parsed.designs || []);
      const reply = parsed.voiceReply || "Here are 3 beautiful designs for you!";
      setAiReply(reply);
      // Speak the AI reply
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(reply);
        u.lang = lang; u.rate = 0.88; u.pitch = 1.05;
        window.speechSynthesis.speak(u);
      }
    } catch(e) {
      // Fallback
      const fallback = [
        { name:"Floral Embroidery Design", description:"Beautiful floral embroidery pattern with roses and leaves. Perfect for borders and centres.", fabricType, motif:"floral", colorPrimary:"#E91E8C", colorSecondary:"#F48FB1", colorAccent:"#880E4F", colorStory:"Soft rose pinks inspired by Indian garden flowers.", designDetails:"Rose motifs at corners with vine border. Centre has a large bloom surrounded by buds.", difficulty:"Medium", time:"3-4 hrs", price:"280", materials:["Embroidery thread","Cotton fabric","Needle","Embroidery hoop","Scissors"], process:[{emoji:"🧵",title:"Transfer Pattern",detail:"Draw or trace the floral pattern onto fabric using washable pen. Mark corner roses and centre bloom.",tip:"Use carbon paper for accurate transfer."},{emoji:"🪡",title:"Prepare Thread",detail:"Cut 60cm lengths of embroidery thread. Separate into 2-3 strands for fine detail work.",tip:"Thinner strands give more delicate results."},{emoji:"✂️",title:"Hoop the Fabric",detail:"Mount fabric tightly in embroidery hoop. Keep it taut but not stretched to avoid puckering."},{emoji:"🌸",title:"Stitch Petals",detail:"Use satin stitch for petals filling from centre out. Work each petal in single direction.",tip:"Keep stitches parallel and even length."},{emoji:"🌿",title:"Add Leaves and Stems",detail:"Use stem stitch for vine stems. Fill leaves with lazy daisy stitch in two shades of green."},{emoji:"✨",title:"Final Details",detail:"Add French knots at flower centres. Outline completed design with back stitch for definition."},{emoji:"🧺",title:"Wash and Press",detail:"Gently hand wash in cold water. Press from reverse with damp cloth to set stitches."}], sellingTip:"Sell in sets of 3 — one plain, one half-done, one finished — at craft fairs for ₹600–800 per set."},
        { name:"Block Print Design", description:"Traditional Indian block print using wooden stamps. Quick and sellable in large quantities.", fabricType, motif:"geometric", colorPrimary:"#C65D00", colorSecondary:"#D4A017", colorAccent:"#8B3A0C", colorStory:"Warm terracotta and turmeric tones inspired by Rajasthan.", designDetails:"Geometric diamond repeat pattern with dot accents. Border stripes frame the design.", difficulty:"Easy", time:"1-2 hrs", price:"180", materials:["Wooden block or stamp","Fabric paint","Cotton fabric","Sponge","Iron"], process:[{emoji:"🎨",title:"Prepare Fabric Paint",detail:"Mix fabric paint to desired consistency. Pour thin layer onto sponge pad for even ink distribution.",tip:"Test on scrap fabric first."},{emoji:"📐",title:"Mark Grid Lines",detail:"Lightly pencil grid lines as guides for even block placement. Space diamonds 2cm apart."},{emoji:"🔲",title:"First Block Print",detail:"Press wooden block firmly and evenly into paint. Press onto fabric with even pressure. Lift straight up.",tip:"Don't twist or slide the block."},{emoji:"🔁",title:"Repeat Pattern",detail:"Continue printing in grid pattern. Reload paint every 2-3 prints for consistent coverage."},{emoji:"⏳",title:"Let Dry",detail:"Allow print to dry completely for 1 hour. Do not touch or stack while wet."},{emoji:"🔥",title:"Heat Set",detail:"Iron from reverse side with dry iron at cotton setting for 3 minutes to permanently set the paint."}], sellingTip:"Offer custom monograms — personalised handkerchiefs sell for ₹50 more each."},
        { name:"Tie-Dye Mandala", description:"Vibrant tie-dye creating natural mandala circles. No special skills needed, stunning results.", fabricType, motif:"mandala", colorPrimary:"#673AB7", colorSecondary:"#E91E8C", colorAccent:"#FF9800", colorStory:"Festival colours — deep violet, hot pink and saffron orange.", designDetails:"Concentric circles of colour radiating from centre fold point. Each ring is a different hue.", difficulty:"Easy", time:"2-3 hrs", price:"220", materials:["White cotton fabric","Fabric dye (3 colours)","Rubber bands","Gloves","Salt"], process:[{emoji:"💧",title:"Wet the Fabric",detail:"Soak clean white fabric in warm water for 5 minutes. Wring out gently — damp not dripping wet.",tip:"Pre-washed fabric absorbs dye better."},{emoji:"🌀",title:"Fold and Bind",detail:"Find exact centre of fabric. Pinch and twist into tight spiral. Secure with 3-4 rubber bands creating wedge sections."},{emoji:"🎨",title:"Apply First Colour",detail:"Wearing gloves, apply first dye colour to centre section with squeeze bottle or spoon. Saturate fully."},{emoji:"🌈",title:"Add More Colours",detail:"Apply second colour to middle band, third to outer band. Keep colours separated by rubber bands.",tip:"Overlap slightly at edges for natural blend."},{emoji:"⏰",title:"Wrap and Wait",detail:"Wrap dyed fabric in plastic cling film. Leave for 6-8 hours or overnight for deepest colours."},{emoji:"🚿",title:"Rinse and Reveal",detail:"Remove rubber bands. Rinse under cold water until water runs clear. Wash in warm soapy water. Dry in shade."}], sellingTip:"Batch-dye 10 at once — takes same time but 10x the product. Sell at ₹220 each or 3 for ₹500."},
      ];
      setDesigns(fallback);
      const msg = "Here are 3 beautiful design ideas for you!";
      setAiReply(msg);
      speak(msg);
    }
    setGenLoading(false);
  };

  /* ── ENHANCE SELL LISTING ── */
  const enhanceSell = async () => {
    if (!sellForm.name) { toast("Please enter product name."); return; }
    setSellLoad(true);
    const prompt = `Create marketplace listing for: "${sellForm.name}", material: "${sellForm.material}", price ₹${sellForm.price}, seller: "${sellForm.seller}", desc: "${sellForm.desc}". Return JSON: { title, description, features:[], storyLine, tags:[] }. Pure JSON only.`;
    const res = await callClaude([{ role:"user", content: prompt }], "Expert marketplace listing writer for rural Indian crafts. Pure JSON only.", 600);
    try { setSellAI(JSON.parse(res.replace(/```json|```/g,"").trim())); speak("Your listing is beautifully enhanced!"); }
    catch(e) { setSellAI({ title:sellForm.name, description:res, features:["Handmade","Eco-friendly","Unique"], storyLine:"Made with love.", tags:["handmade","eco","craft"] }); }
    setSellLoad(false);
  };

  const publishProduct = () => {
    if (!sellForm.name || !sellForm.price) { toast("Fill name and price first."); return; }
    const p = { id:Date.now(), name:sellAI?.title||sellForm.name, seller:sellForm.seller||"Artisan", price:parseInt(sellForm.price)||300, original:Math.round((parseInt(sellForm.price)||300)*1.35), emoji:"🌿", badge:"New", color:"#7B9E6B", description:sellAI?.description||sellForm.desc, rating:4.5, reviews:0, userImage:sellImg };
    setProducts(prev=>[p,...prev]);
    toast("🎉 Your product is live!"); speak("Congratulations! Your product is live on the marketplace.");
    setSellStep(3);
  };

  /* ── AI CHAT ── */
  const sendChat = async (input) => {
    if (!input?.trim() || chatLoad) return;
    setChatInput(""); setChatMsgs(prev=>[...prev,{role:"user",text:input.trim()}]); setChatLoad(true);
    const history = chatMsgs.slice(-6).map(m=>({role:m.role,content:m.text}));
    history.push({role:"user",content:input.trim()});
    const langName = LANGS.find(l=>l.code===lang)?.name||"English";
    const res = await callClaude(history, `You are a friendly AI guide for rural women artisans in India. Help with fabric design, craft techniques, pricing, selling. Reply ONLY in ${langName}. Warm, simple language. Under 80 words.`, 600);
    const reply = res || "I'm here to help! Please try again.";
    setChatMsgs(prev=>[...prev,{role:"assistant",text:reply}]); setChatLoad(false);
    speak(reply);
  };

  const totalCart = cart.reduce((s,p)=>s+p.price,0);
  const langName  = LANGS.find(l=>l.code===lang)?.name||"English";

  /* ══════════════════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════════════════ */
  return (
    <div style={{ fontFamily:"'DM Sans',sans-serif", background:"#F5F0EA", minHeight:"100vh", width:"100%", overflowX:"hidden", color:"#2C1810" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,700;1,9..40,400&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        html,body{width:100%;overflow-x:hidden}
        #root{width:100%;display:block}
        .btn-p{background:linear-gradient(135deg,#C65D00,#8B4513);color:white;border:none;padding:11px 24px;border-radius:50px;font-size:14px;cursor:pointer;font-family:'DM Sans',sans-serif;font-weight:700;transition:all .3s;box-shadow:0 4px 16px rgba(198,93,0,.35)}
        .btn-p:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(198,93,0,.45)}
        .btn-p:disabled{opacity:.5;cursor:not-allowed;transform:none}
        .btn-s{background:white;color:#C65D00;border:2px solid #C65D00;padding:10px 20px;border-radius:50px;font-size:13px;cursor:pointer;font-family:'DM Sans',sans-serif;font-weight:700;transition:all .3s}
        .btn-s:hover{background:#C65D00;color:white}
        .card{background:white;border-radius:20px;box-shadow:0 4px 24px rgba(44,24,16,.08);overflow:hidden;transition:all .35s}
        .card:hover{transform:translateY(-3px);box-shadow:0 12px 36px rgba(44,24,16,.12)}
        .upload-z{border:2.5px dashed #C65D00;border-radius:16px;padding:28px 16px;text-align:center;cursor:pointer;transition:all .3s;background:rgba(198,93,0,.03)}
        .upload-z:hover{background:rgba(198,93,0,.07)}
        .nav-b{background:transparent;color:rgba(255,255,255,.65);border:none;padding:6px 10px;border-radius:10px;cursor:pointer;font-size:12px;font-family:'DM Sans',sans-serif;font-weight:700;transition:all .2s;display:flex;align-items:center;gap:4px;white-space:nowrap}
        .nav-b:hover{color:white;background:rgba(255,255,255,.1)}
        .nav-b.act{background:rgba(198,93,0,.8);color:white}
        .lang-b{padding:4px 10px;border-radius:16px;font-size:11px;cursor:pointer;font-family:'DM Sans',sans-serif;font-weight:700;transition:all .2s;border:1.5px solid rgba(255,255,255,.15);color:rgba(255,255,255,.65);background:transparent}
        .lang-b:hover{border-color:rgba(255,255,255,.5);color:white}
        .lang-b.act{background:#C65D00;color:white;border-color:#C65D00}
        .cb-u{background:linear-gradient(135deg,#C65D00,#8B4513);color:white;border-radius:18px 18px 4px 18px;padding:11px 15px;max-width:80%;font-size:14px;line-height:1.65}
        .cb-a{background:white;border:1.5px solid #E8DDD5;color:#2C1810;border-radius:18px 18px 18px 4px;padding:11px 15px;max-width:80%;font-size:14px;line-height:1.65}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes micPulse{0%{box-shadow:0 0 0 0 rgba(229,57,53,.55)}70%{box-shadow:0 0 0 16px rgba(229,57,53,0)}100%{box-shadow:0 0 0 0 rgba(229,57,53,0)}}
        @keyframes speakPulse{0%,100%{box-shadow:0 0 0 0 rgba(198,93,0,.5),0 4px 14px rgba(198,93,0,.4)}50%{box-shadow:0 0 0 10px rgba(198,93,0,0),0 4px 14px rgba(198,93,0,.4)}}
        @keyframes voiceRing{0%{transform:scale(1);opacity:.9}100%{transform:scale(2.8);opacity:0}}
        @keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @keyframes glow{0%,100%{box-shadow:0 0 20px rgba(198,93,0,.3)}50%{box-shadow:0 0 40px rgba(198,93,0,.65)}}
        @keyframes blink{0%,100%{opacity:1}50%{opacity:.35}}
        .fade-up{animation:fadeUp .45s ease forwards}
        .float{animation:float 3s ease-in-out infinite}
        .spin{animation:spin 1s linear infinite;display:inline-block}
        .glow-b{animation:glow 2s ease-in-out infinite}
        .blink{animation:blink 1.2s infinite}
        @media(max-width:640px){.hide-sm{display:none!important}.g2{grid-template-columns:1fr!important}main{padding:16px 14px 100px!important}header{padding:0 14px!important}}
      `}</style>

      {/* ── Toast ── */}
      {notif && (
        <div style={{ position:"fixed",top:68,right:16,background:"#1A0E08",color:"white",padding:"10px 18px",borderRadius:14,zIndex:6000,fontSize:13,fontWeight:700,boxShadow:"0 8px 28px rgba(0,0,0,.3)",animation:"fadeUp .3s ease",maxWidth:300 }}>
          {notif}
        </div>
      )}

      {/* ── Cart Drawer ── */}
      {cartOpen && (
        <div style={{ position:"fixed",inset:0,zIndex:5000,display:"flex" }}>
          <div onClick={()=>setCartOpen(false)} style={{ flex:1,background:"rgba(0,0,0,.45)" }}/>
          <div style={{ width:340,background:"white",height:"100vh",overflowY:"auto",padding:24,boxShadow:"-8px 0 40px rgba(0,0,0,.2)" }}>
            <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20 }}>
              <div style={{display:"flex",gap:10,alignItems:"center"}}>
                <h2 style={{ fontFamily:"'Sora',sans-serif",fontSize:20,fontWeight:800 }}>🛒 Cart ({cart.length})</h2>
                <SpeakBtn text={`You have ${cart.length} items totalling ${totalCart} rupees in your cart.`} lang={lang} size="sm"/>
              </div>
              <button onClick={()=>setCartOpen(false)} style={{ background:"#F0E8E0",border:"none",borderRadius:"50%",width:34,height:34,cursor:"pointer",fontSize:16 }}>✕</button>
            </div>
            {cart.length===0
              ? <div style={{textAlign:"center",padding:40,color:"#8B6355"}}><div style={{fontSize:48,marginBottom:12}}>🛒</div><p>Your cart is empty</p></div>
              : <>
                  {cart.map((item,i)=>(
                    <div key={i} style={{ display:"flex",gap:12,padding:"12px 0",borderBottom:"1px solid #F0E8E0" }}>
                      <div style={{ width:50,height:50,borderRadius:12,background:`${item.color}22`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,flexShrink:0 }}>
                        {item.userImage ? <img src={item.userImage} alt="" style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:12}}/> : item.emoji}
                      </div>
                      <div style={{flex:1}}>
                        <p style={{fontFamily:"'DM Sans',sans-serif",fontSize:13,fontWeight:700}}>{item.name}</p>
                        <p style={{fontFamily:"'DM Sans',sans-serif",fontSize:11,color:"#8B6355"}}>{item.seller}</p>
                      </div>
                      <span style={{fontFamily:"'Sora',sans-serif",fontSize:15,fontWeight:800,color:"#C65D00"}}>₹{item.price}</span>
                    </div>
                  ))}
                  <div style={{marginTop:20,paddingTop:16,borderTop:"2px solid #F0E8E0"}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:16}}>
                      <span style={{fontFamily:"'DM Sans',sans-serif",fontWeight:700,fontSize:16}}>Total:</span>
                      <span style={{fontFamily:"'Sora',sans-serif",fontSize:22,fontWeight:800,color:"#C65D00"}}>₹{totalCart}</span>
                    </div>
                    <button className="btn-p" style={{width:"100%",fontSize:15}} onClick={()=>{toast("🎉 Order placed! Thank you!");setCart([]);setCartOpen(false);}}>
                      Place Order & Support Artisans
                    </button>
                  </div>
                </>
            }
          </div>
        </div>
      )}

      {/* ── Language Bar ── */}
      <div style={{ background:"#0F0805",padding:"5px 40px",display:"flex",alignItems:"center",gap:5,flexWrap:"wrap",justifyContent:"center",borderBottom:"1px solid rgba(255,255,255,.06)",width:"100%" }}>
        <span style={{ color:"rgba(255,255,255,.4)",fontSize:10,fontWeight:700,marginRight:4 }}>🌐 Language:</span>
        {LANGS.map(l=>(
          <button key={l.code} onClick={()=>{ setLang(l.code); if("speechSynthesis" in window){window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(GREETINGS[l.code]);u.lang=l.code;u.rate=0.88;window.speechSynthesis.speak(u);} }} className={`lang-b${lang===l.code?" act":""}`}>
            {l.label}
          </button>
        ))}
        <SpeakBtn text={GREETINGS[lang]} lang={lang} size="sm" style={{background:"rgba(255,255,255,.1)",color:"rgba(255,255,255,.8)",marginLeft:4}}/>
      </div>

      {/* ── Header ── */}
      <header style={{ background:"linear-gradient(135deg,#1A0E08,#5D2A0C)",padding:"0 40px",position:"sticky",top:0,zIndex:300,boxShadow:"0 2px 20px rgba(0,0,0,.35)",width:"100%" }}>
        <div style={{ width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",height:58 }}>
          <div onClick={()=>setPage("home")} style={{ cursor:"pointer",display:"flex",alignItems:"center",gap:10 }}>
            <div style={{ width:36,height:36,background:"linear-gradient(135deg,#C65D00,#D4A017)",borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18 }}>🌿</div>
            <div>
              <div style={{ fontFamily:"'Sora',sans-serif",fontSize:15,fontWeight:800,color:"white",letterSpacing:.5 }}>WASTE2WEALTH</div>
              <div style={{ fontSize:8,color:"#D4A017",letterSpacing:2,fontWeight:700 }}>FABRIC DESIGN STUDIO</div>
            </div>
          </div>
          <nav style={{ display:"flex",gap:2 }}>
            {[
              {id:"home",      icon:"🏠", label:"Home"},
              {id:"studio",    icon:"🎨", label:"Design Studio"},
              {id:"tutorials", icon:"📚", label:"Learn"},
              {id:"market",    icon:"🛍️", label:"Shop"},
              {id:"sell",      icon:"💰", label:"Sell"},
              {id:"chat",      icon:"🤝", label:"AI Help"},
            ].map(n=>(
              <button key={n.id} onClick={()=>setPage(n.id)} className={`nav-b${page===n.id?" act":""}`}>
                <span>{n.icon}</span><span className="hide-sm">{n.label}</span>
              </button>
            ))}
          </nav>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <SpeakBtn text={GREETINGS[lang]} lang={lang} size="sm" style={{background:"rgba(255,255,255,.12)",color:"rgba(255,255,255,.85)"}}/>
            <button onClick={()=>setCartOpen(true)} style={{ background:"rgba(255,255,255,.12)",border:"none",borderRadius:10,padding:"6px 12px",cursor:"pointer",color:"white",fontSize:13,fontWeight:700,display:"flex",alignItems:"center",gap:5 }}>
              🛒{cart.length>0&&<span style={{background:"#C65D00",borderRadius:"50%",width:18,height:18,fontSize:10,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800}}>{cart.length}</span>}
            </button>
          </div>
        </div>
      </header>

      <main style={{ width:"100%",padding:"24px 40px 100px" }}>

        {/* ════════════════════ HOME ════════════════════ */}
        {page==="home" && (
          <div className="fade-up">
            {/* Hero */}
            <div style={{ background:"linear-gradient(135deg,#2C1810,#7B3A10,#C65D00)",borderRadius:28,padding:"48px 40px",marginBottom:32,position:"relative",overflow:"hidden" }}>
              <div style={{ position:"absolute",top:-40,right:-40,width:220,height:220,borderRadius:"50%",background:"rgba(212,160,23,.12)",pointerEvents:"none" }}/>
              <div style={{ position:"relative",zIndex:1 }}>
                <div style={{ display:"flex",gap:10,marginBottom:16,flexWrap:"wrap" }}>
                  <span style={{ background:"rgba(212,160,23,.25)",color:"#D4A017",border:"1px solid #D4A017",borderRadius:20,padding:"3px 12px",fontSize:11,fontWeight:800 }}>🌱 Rural Women Empowerment</span>
                  <span style={{ background:"rgba(46,125,50,.25)",color:"#4CAF50",border:"1px solid #4CAF50",borderRadius:20,padding:"3px 12px",fontSize:11,fontWeight:800 }}>🇮🇳 Made in India</span>
                </div>
                <h1 style={{ fontFamily:"'Sora',sans-serif",fontWeight:800,fontSize:"clamp(1.8rem,5vw,3rem)",color:"white",marginBottom:10,lineHeight:1.15 }}>
                  Upload Fabric. Speak Your Idea.<br/><span style={{color:"#D4A017"}}>AI Designs It + Teaches You! 🎨</span>
                </h1>
                <p style={{ fontSize:16,color:"rgba(255,255,255,.8)",maxWidth:520,lineHeight:1.7,marginBottom:28 }}>
                  Upload a photo of your t-shirt, handkerchief, saree or any fabric. Speak your design idea in your language. AI creates a beautiful visual design AND teaches you the complete making process step by step!
                </p>
                <div style={{display:"flex",gap:12,flexWrap:"wrap",alignItems:"center"}}>
                  <button className="btn-p glow-b" style={{fontSize:15,padding:"13px 28px"}} onClick={()=>setPage("studio")}>🎤 Start Designing</button>
                  <button className="btn-s" style={{fontSize:15,background:"rgba(255,255,255,.1)",color:"white",borderColor:"rgba(255,255,255,.4)"}} onClick={()=>setPage("tutorials")}>📚 Watch Tutorials</button>
                  <SpeakBtn text="Welcome! Upload your fabric photo and speak your design idea. AI will create a beautiful design and teach you how to make it step by step!" lang={lang} size="lg" style={{background:"rgba(255,255,255,.15)",color:"white"}}/>
                </div>
              </div>
            </div>

            {/* How it works */}
            <div style={{marginBottom:32}}>
              <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20}}>
                <h2 style={{fontFamily:"'Sora',sans-serif",fontSize:"1.5rem",fontWeight:800}}>How It Works</h2>
                <SpeakBtn text="Step 1: Upload fabric photo. Step 2: Speak your design idea in your language. Step 3: AI creates visual design and step by step process. Step 4: Sell and earn money!" lang={lang}/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:18}}>
                {[
                  {step:"01",icon:"📸",title:"Upload Fabric",desc:"Photo of your t-shirt, handkerchief, saree, dupatta — anything!",color:"#C65D00"},
                  {step:"02",icon:"🎤",title:"Speak Your Idea",desc:"Say what design you want in Hindi, Tamil, Telugu, Kannada, Malayalam or English.",color:"#9C27B0"},
                  {step:"03",icon:"🎨",title:"AI Designs It",desc:"AI creates 3 beautiful visual designs on your exact fabric shape with colour details.",color:"#228B22"},
                  {step:"04",icon:"🛠",title:"Learn the Process",desc:"Complete step-by-step making process with voice instructions in your language.",color:"#1565C0"},
                  {step:"05",icon:"💰",title:"Sell & Earn",desc:"List your finished product. Buyers across India purchase directly from you.",color:"#D4A017"},
                ].map(f=>(
                  <div key={f.step} className="card" style={{padding:22}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}>
                      <span style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:800,color:f.color,opacity:.5}}>{f.step}</span>
                      <span style={{fontSize:28}}>{f.icon}</span>
                    </div>
                    <h3 style={{fontFamily:"'Sora',sans-serif",fontSize:15,fontWeight:800,marginBottom:6}}>{f.title}</h3>
                    <p style={{fontSize:13,color:"#8B6355",lineHeight:1.65,marginBottom:12}}>{f.desc}</p>
                    <SpeakBtn text={`${f.title}. ${f.desc}`} lang={lang} size="sm"/>
                  </div>
                ))}
              </div>
            </div>

            {/* Featured products */}
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
              <div style={{display:"flex",gap:10,alignItems:"center"}}>
                <h2 style={{fontFamily:"'Sora',sans-serif",fontSize:"1.4rem",fontWeight:800}}>Featured Products</h2>
                <SpeakBtn text="Browse beautiful handmade fabric products made by rural women artisans across India." lang={lang} size="sm"/>
              </div>
              <button className="btn-s" style={{fontSize:12}} onClick={()=>setPage("market")}>View All →</button>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(210px,1fr))",gap:16}}>
              {products.slice(0,4).map(p=>(
                <div key={p.id} className="card">
                  <div style={{height:110,background:`linear-gradient(135deg,${p.color}33,${p.color}66)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:48,overflow:"hidden"}}>
                    {p.userImage?<img src={p.userImage} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:p.emoji}
                  </div>
                  <div style={{padding:14}}>
                    <span style={{background:`${p.color}22`,color:p.color,borderRadius:20,padding:"2px 10px",fontSize:10,fontWeight:800,display:"inline-block",marginBottom:6}}>{p.badge}</span>
                    <h4 style={{fontFamily:"'Sora',sans-serif",fontSize:13,fontWeight:700,marginBottom:3,lineHeight:1.3}}>{p.name}</h4>
                    <p style={{fontSize:11,color:"#8B6355",marginBottom:8}}>by {p.seller}</p>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <span style={{fontFamily:"'Sora',sans-serif",fontSize:17,fontWeight:800,color:"#C65D00"}}>₹{p.price}</span>
                      <div style={{display:"flex",gap:6}}>
                        <SpeakBtn text={`${p.name} by ${p.seller}. Price ${p.price} rupees. ${p.description}`} lang={lang} size="sm"/>
                        <button className="btn-p" style={{fontSize:11,padding:"6px 13px"}} onClick={()=>addToCart(p)}>Add</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ════════════════════ DESIGN STUDIO ════════════════════ */}
        {page==="studio" && (
          <div className="fade-up">
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
              <h1 style={{fontFamily:"'Sora',sans-serif",fontSize:"1.8rem",fontWeight:800}}>🎨 Fabric Design Studio</h1>
              <SpeakBtn text="Upload your fabric photo, choose the type, and speak your design idea. AI will create 3 beautiful designs with complete making process in your language!" lang={lang}/>
            </div>
            <p style={{fontSize:15,color:"#8B6355",marginBottom:28,lineHeight:1.65,maxWidth:620}}>
              Upload any fabric — handkerchief, t-shirt, saree, dupatta. Speak your idea. AI creates the visual design AND teaches the complete making process!
            </p>

            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:28}} className="g2">

              {/* ── LEFT: INPUT PANEL ── */}
              <div>

                {/* Fabric type selector */}
                <div className="card" style={{padding:20,marginBottom:18}}>
                  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
                    <h3 style={{fontFamily:"'Sora',sans-serif",fontSize:15,fontWeight:800}}>Step 1: Choose Fabric Type</h3>
                    <SpeakBtn text="Choose what type of fabric you have. Handkerchief, t-shirt, saree, dupatta or other cloth." lang={lang} size="sm"/>
                  </div>
                  <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                    {FABRIC_TYPES.map(ft=>(
                      <button key={ft.id} onClick={()=>setFabricType(ft.id)}
                        style={{padding:"8px 14px",borderRadius:20,border:`2px solid ${fabricType===ft.id?"#C65D00":"#E8DDD5"}`,background:fabricType===ft.id?"#C65D00":"white",color:fabricType===ft.id?"white":"#5D3A2A",fontSize:12,cursor:"pointer",fontWeight:700,transition:"all .2s"}}>
                        {ft.label}
                      </button>
                    ))}
                  </div>
                  <p style={{fontSize:11,color:"#8B6355",marginTop:8}}>Selected: {FABRIC_TYPES.find(f=>f.id===fabricType)?.hint}</p>
                </div>

                {/* Photo upload */}
                <div className="card" style={{padding:20,marginBottom:18}}>
                  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
                    <h3 style={{fontFamily:"'Sora',sans-serif",fontSize:15,fontWeight:800}}>Step 2: Upload Fabric Photo (Optional)</h3>
                    <SpeakBtn text="Take a clear photo of your fabric and upload it here. AI will design directly on it!" lang={lang} size="sm"/>
                  </div>
                  <label className="upload-z" style={{display:"block"}}>
                    <input type="file" accept="image/*" style={{display:"none"}}
                      onChange={async e=>{ if(e.target.files[0]){const b=await fileToB64(e.target.files[0]);setFabricImg(b);toast("📸 Fabric photo ready!");speak("Photo uploaded! Now speak your design idea.");} }}/>
                    {fabricImg
                      ? <div><img src={fabricImg} alt="fabric" style={{width:"100%",maxHeight:160,objectFit:"cover",borderRadius:10}}/><p style={{fontSize:12,color:"#228B22",marginTop:6,fontWeight:700}}>✅ Photo ready — AI will design on it!</p></div>
                      : <div><div style={{fontSize:40,marginBottom:8}}>📷</div><p style={{fontSize:13,fontWeight:700,color:"#C65D00"}}>Tap to upload your {FABRIC_TYPES.find(f=>f.id===fabricType)?.label} photo</p><p style={{fontSize:11,color:"#B0907A",marginTop:3}}>jpg, png — clear photo gives better designs</p></div>
                    }
                  </label>
                </div>

                {/* BIG MIC — voice idea */}
                <div className="card" style={{padding:24,marginBottom:18,background:"linear-gradient(145deg,#1A0E08,#4A1A08)",color:"white"}}>
                  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:6}}>
                    <h3 style={{fontFamily:"'Sora',sans-serif",fontSize:16,fontWeight:800,color:"#D4A017"}}>Step 3: Speak Your Idea 🎤</h3>
                    <SpeakBtn text={`Tell AI what design you want. Speak in ${langName}! For example: I want roses and vines on the border.`} lang={lang} size="sm" style={{background:"rgba(255,255,255,.15)",color:"white"}}/>
                  </div>
                  <p style={{fontSize:12,color:"rgba(255,255,255,.55)",marginBottom:18}}>
                    Say it in {langName} — e.g. "I want roses on corners with a vine border" or "block print geometric in blue and gold"
                  </p>

                  {/* Big mic button */}
                  <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:14}}>
                    <div style={{position:"relative"}}>
                      {listening && (
                        <>
                          <div style={{position:"absolute",inset:-14,borderRadius:"50%",border:"2.5px solid #E53935",animation:"voiceRing 1.4s ease-out infinite"}}/>
                          <div style={{position:"absolute",inset:-7,borderRadius:"50%",border:"2px solid #E53935",animation:"voiceRing 1.4s ease-out infinite",animationDelay:".6s"}}/>
                        </>
                      )}
                      <button onClick={()=>{ if(listening){micStop();} else {setVoiceIdea(""); micStart(txt=>{setVoiceIdea(txt);});} }}
                        style={{
                          width:90,height:90,borderRadius:"50%",border:"none",cursor:"pointer",fontSize:36,
                          display:"flex",alignItems:"center",justifyContent:"center",transition:"all .3s",
                          background: listening ? "linear-gradient(135deg,#E53935,#B71C1C)" : "linear-gradient(135deg,#C65D00,#8B4513)",
                          color:"white",
                          boxShadow: listening ? "0 0 0 8px rgba(229,57,53,.25),0 8px 28px rgba(229,57,53,.5)" : "0 8px 28px rgba(198,93,0,.5)",
                          animation: listening ? "micPulse 1s infinite" : "none",
                        }}>
                        {listening?"⏹":"🎤"}
                      </button>
                    </div>
                    {listening
                      ? <div style={{textAlign:"center"}}>
                          <p style={{fontSize:13,color:"#EF9A9A",fontWeight:700}} className="blink">🔴 Listening… speak now</p>
                          {interim && <p style={{fontSize:12,color:"rgba(255,255,255,.75)",marginTop:4,background:"rgba(229,57,53,.1)",borderRadius:10,padding:"6px 14px"}}>"{interim}"</p>}
                        </div>
                      : <p style={{fontSize:12,color:"rgba(255,255,255,.5)",textAlign:"center"}}>{micOK ? "Tap mic & speak in "+langName : "🎤 Voice not supported — type below"}</p>
                    }
                  </div>

                  {voiceIdea && !listening && (
                    <div style={{marginTop:14,background:"rgba(255,255,255,.1)",borderRadius:12,padding:"10px 14px",border:"1px solid rgba(255,255,255,.18)"}}>
                      <p style={{fontSize:11,color:"#D4A017",fontWeight:700,marginBottom:3}}>You said:</p>
                      <p style={{fontSize:14,color:"white",lineHeight:1.5}}>"{voiceIdea}"</p>
                      <div style={{display:"flex",gap:8,marginTop:8}}>
                        <SpeakBtn text={voiceIdea} lang={lang} size="sm" style={{background:"rgba(255,255,255,.15)",color:"white"}}/>
                        <button onClick={()=>setVoiceIdea("")} style={{background:"rgba(255,255,255,.12)",border:"none",color:"rgba(255,255,255,.6)",borderRadius:10,padding:"4px 10px",fontSize:11,cursor:"pointer"}}>Clear ✕</button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Text fallback */}
                <div className="card" style={{padding:18,marginBottom:18}}>
                  <p style={{fontSize:13,fontWeight:700,color:"#8B4513",marginBottom:10}}>Or type your design idea:</p>
                  <textarea value={voiceIdea} onChange={e=>setVoiceIdea(e.target.value)} rows={3}
                    placeholder={`Type in ${langName} — e.g. "I want a floral embroidery with roses on corners and a vine border in pink and green"`}
                    style={{width:"100%",padding:"10px 14px",border:"2px solid #E8DDD5",borderRadius:12,fontSize:13,outline:"none",background:"#FEFCFA",color:"#2C1810",resize:"vertical",lineHeight:1.6,fontFamily:"'DM Sans',sans-serif"}}/>
                  {/* Quick examples */}
                  <p style={{fontSize:11,color:"#8B6355",marginTop:10,marginBottom:6}}>💡 Quick ideas — tap to try:</p>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    {[
                      "Floral embroidery with roses on corners",
                      "Geometric block print in blue and gold",
                      "Mandala tie-dye in purple and pink",
                      "Traditional paisley border design",
                      "Simple dot pattern for beginners",
                    ].map((ex,i)=>(
                      <button key={i} onClick={()=>{setVoiceIdea(ex);speak(ex);}}
                        style={{background:"#FFF3E0",border:"1.5px solid #FFD4A0",borderRadius:16,padding:"5px 12px",fontSize:11,cursor:"pointer",color:"#8B4513",fontWeight:600,transition:"all .2s"}}
                        onMouseOver={e=>{e.currentTarget.style.background="#C65D00";e.currentTarget.style.color="white";}}
                        onMouseOut={e=>{e.currentTarget.style.background="#FFF3E0";e.currentTarget.style.color="#8B4513";}}>
                        {ex}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Generate button */}
                <button className="btn-p" style={{width:"100%",fontSize:16,padding:"15px"}}
                  onClick={generateDesigns} disabled={genLoading||(!voiceIdea.trim()&&!fabricImg)}>
                  {genLoading
                    ? <span style={{display:"flex",alignItems:"center",gap:10,justifyContent:"center"}}><span className="spin">⚙️</span> Creating Your Designs…</span>
                    : "✨ Generate Designs + Process →"
                  }
                </button>
              </div>

              {/* ── RIGHT: RESULTS ── */}
              <div>
                {genLoading && (
                  <div style={{textAlign:"center",padding:60}}>
                    <div style={{fontSize:60,marginBottom:16}} className="float">🎨</div>
                    <p style={{fontFamily:"'Sora',sans-serif",fontSize:18,fontWeight:700,color:"#C65D00",marginBottom:8}}>Creating your designs…</p>
                    <p style={{fontSize:13,color:"#8B6355",marginBottom:16}}>AI is crafting beautiful fabric designs in {langName}</p>
                    <div style={{display:"flex",gap:6,justifyContent:"center"}}>
                      {[0,1,2].map(i=><div key={i} style={{width:10,height:10,borderRadius:"50%",background:"#C65D00",animation:`blink 1.2s infinite`,animationDelay:`${i*.3}s`}}/>)}
                    </div>
                  </div>
                )}

                {/* AI spoken reply */}
                {aiReply && designs && !genLoading && (
                  <div style={{background:"linear-gradient(135deg,#E8F5E9,#F1F8E9)",borderRadius:16,padding:"14px 18px",marginBottom:20,border:"1.5px solid #C8E6C9",display:"flex",gap:12,alignItems:"flex-start"}}>
                    <span style={{fontSize:24,flexShrink:0}}>🤝</span>
                    <div style={{flex:1}}>
                      <p style={{fontSize:14,color:"#2E7D32",lineHeight:1.65}}>{aiReply}</p>
                    </div>
                    <SpeakBtn text={aiReply} lang={lang} size="sm"/>
                  </div>
                )}

                {designs && !genLoading && (
                  <>
                    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:18}}>
                      <h2 style={{fontFamily:"'Sora',sans-serif",fontSize:19,fontWeight:800}}>✨ Your 3 Designs</h2>
                      <SpeakBtn text={`AI created ${designs.length} designs for you. ${designs.map((d,i)=>`Design ${i+1}: ${d.name}. ${d.description}`).join(". ")}`} lang={lang}/>
                    </div>
                    <div style={{display:"flex",flexDirection:"column",gap:22}}>
                      {designs.map((design,i)=>(
                        <DesignResultCard
                          key={i}
                          design={{...design, id:i+1}}
                          fabricType={fabricType}
                          lang={lang}
                          onSell={()=>{ setSellForm(f=>({...f,name:design.name,material:(design.materials||[]).join(", "),price:design.price,desc:design.description})); setPage("sell"); }}
                          onAddToCart={()=>addToCart({ id:Date.now()+i, name:design.name, seller:"Your Design", price:parseInt(design.price)||300, original:parseInt(design.price)*1.3||390, emoji:"🌸", badge:"Custom", color:design.colorPrimary||"#C65D00", description:design.description, rating:5, reviews:0 })}
                        />
                      ))}
                    </div>
                  </>
                )}

                {!designs && !genLoading && (
                  <div className="card" style={{padding:48,textAlign:"center",border:"2px dashed #E8DDD5"}}>
                    <div style={{fontSize:64,marginBottom:16}} className="float">🎨</div>
                    <h3 style={{fontFamily:"'Sora',sans-serif",fontSize:18,fontWeight:800,color:"#8B6355",marginBottom:10}}>Ready to Design!</h3>
                    <p style={{fontSize:14,color:"#B0907A",lineHeight:1.65,marginBottom:16}}>
                      Upload a fabric photo, choose the type, and press the mic button to speak your design idea in {langName}. AI will create 3 beautiful designs with full making process!
                    </p>
                    <SpeakBtn text={`Upload your fabric photo and speak your design idea in ${langName}. AI will create 3 beautiful designs with step by step making process!`} lang={lang} style={{margin:"0 auto"}}/>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════ TUTORIALS ════════════════════ */}
        {page==="tutorials" && (
          <div className="fade-up">
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
              <h1 style={{fontFamily:"'Sora',sans-serif",fontSize:"1.8rem",fontWeight:800}}>📚 Craft Tutorials</h1>
              <SpeakBtn text="Learn to make beautiful fabric designs step by step with voice instructions in your language." lang={lang}/>
            </div>
            <p style={{fontSize:15,color:"#8B6355",marginBottom:24}}>Voice-guided tutorials in your language. Learn at your own pace!</p>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:20}}>
              {[
                { title:"Hand Embroidery Basics", mat:"Cotton + Thread", time:"3-4 hrs", earn:"₹200-500", diff:"Easy", emoji:"🌸", color:"#E91E8C", tag:"Beginner",
                  voice:"Learn basic hand embroidery. Choose cotton fabric and colourful thread. Start with simple satin stitch for petals and stem stitch for vines. Practice on scrap fabric first.",
                  steps:["Transfer your design onto fabric with a washable pen","Thread needle with 2 strands of embroidery floss","Use satin stitch to fill flower petals","Use stem stitch for stems and vines","Add French knots for flower centres","Iron on reverse to finish"] },
                { title:"Block Printing on Fabric", mat:"Fabric + Wooden Block + Paint", time:"1-2 hrs", earn:"₹150-350", diff:"Easy", emoji:"🔲", color:"#C65D00", tag:"Quick Sell",
                  voice:"Block printing is easy and quick. Mix fabric paint, press wooden block onto sponge pad, then stamp onto fabric. Repeat in a pattern. Iron to set.",
                  steps:["Wash and iron fabric completely flat","Pour fabric paint into shallow tray","Dip wooden block evenly into paint","Press block firmly onto fabric — don't slide","Lift block straight up, repeat in pattern","Let dry 1 hour then iron from reverse"] },
                { title:"Tie-Dye Techniques", mat:"White cotton + Dye + Rubber bands", time:"2-3 hrs + drying", earn:"₹180-400", diff:"Easy", emoji:"🌀", color:"#9C27B0", tag:"Trending",
                  voice:"Tie dye creates beautiful swirling colour patterns. Wet white fabric. Fold or twist into patterns. Bind with rubber bands. Apply dye. Wait 6 hours. Rinse to reveal!",
                  steps:["Wash white cotton fabric to remove sizing","Wet fabric thoroughly then wring out","Twist or fold fabric into desired pattern","Secure tightly with multiple rubber bands","Apply fabric dye with squeeze bottle","Wrap in plastic, leave overnight","Remove bands, rinse cold water until clear","Wash in warm water and dry in shade"] },
                { title:"Kalamkari Pen Drawing", mat:"Cotton + Kalamkari pen + Natural dye", time:"4-6 hrs", earn:"₹400-800", diff:"Medium", emoji:"🖌️", color:"#228B22", tag:"Artisan",
                  voice:"Kalamkari is a traditional Indian art using natural dyes and hand drawing. Draw mythological figures or nature scenes directly on fabric with a bamboo pen dipped in natural dye.",
                  steps:["Treat cotton with myrobalan solution and dry","Prepare natural dye — indigo or pomegranate","Make bamboo pen or use kalam pen","Sketch design lightly with pencil first","Trace with kalam pen dipped in black dye","Fill colours section by section after each dries","Wash in river or clean water to fix colours","Sun dry for brightness"] },
                { title:"Bead and Mirror Work", mat:"Fabric + Beads + Mirror pieces + Thread", time:"5-7 hrs", earn:"₹500-1200", diff:"Advanced", emoji:"💎", color:"#D4A017", tag:"Festival",
                  voice:"Mirror work or shisha embroidery is a traditional Rajasthani and Gujarati art. Small mirrors are couched onto fabric with colourful thread frames. Very popular at festivals.",
                  steps:["Choose small circular mirror pieces 1-2cm","Place mirror on fabric, hold with thumb","Create buttonhole stitch ring around mirror to hold it","Build decorative thread frame around mirror","Add beads at stitch intersections for richness","Fill background with chain or running stitch","Work in sections — centre then outward"] },
              ].map((tut,idx)=>(
                <div key={idx} className="card" style={{padding:0}}>
                  <div style={{height:120,background:`linear-gradient(135deg,${tut.color}33,${tut.color}77)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:56,position:"relative"}}>
                    {tut.emoji}
                    <span style={{position:"absolute",top:10,right:10,background:tut.color,color:"white",borderRadius:20,padding:"3px 10px",fontSize:10,fontWeight:800}}>{tut.tag}</span>
                  </div>
                  <div style={{padding:18}}>
                    <h3 style={{fontFamily:"'Sora',sans-serif",fontSize:15,fontWeight:800,marginBottom:4}}>{tut.title}</h3>
                    <p style={{fontSize:11,color:"#8B6355",marginBottom:10}}>{tut.mat}</p>
                    <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:12}}>
                      <span style={{background:"#FFF3E0",color:"#C65D00",borderRadius:20,padding:"2px 10px",fontSize:10,fontWeight:700}}>⚡ {tut.diff}</span>
                      <span style={{background:"#E3F2FD",color:"#1565C0",borderRadius:20,padding:"2px 10px",fontSize:10,fontWeight:700}}>⏱ {tut.time}</span>
                      <span style={{background:"#E8F5E9",color:"#228B22",borderRadius:20,padding:"2px 10px",fontSize:10,fontWeight:700}}>💰 {tut.earn}</span>
                    </div>
                    <div style={{background:"#FFFBF8",borderRadius:12,padding:"10px 12px",marginBottom:12,border:"1px solid #FFE8D5",maxHeight:120,overflowY:"auto"}}>
                      {tut.steps.map((s,i)=>(
                        <div key={i} style={{display:"flex",gap:8,marginBottom:5}}>
                          <span style={{fontWeight:800,color:tut.color,fontSize:12,minWidth:18}}>{i+1}.</span>
                          <span style={{fontSize:12,color:"#5D3A2A",lineHeight:1.5}}>{s}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{display:"flex",gap:8}}>
                      <button className="btn-p" style={{flex:1,fontSize:12}} onClick={()=>{ speak(tut.voice + " Steps: " + tut.steps.join(". ")); }}>▶ Play Voice Guide</button>
                      <SpeakBtn text={tut.voice + " Steps: " + tut.steps.join(". ")} lang={lang} size="sm"/>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ════════════════════ MARKETPLACE ════════════════════ */}
        {page==="market" && (
          <div className="fade-up">
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
              <h1 style={{fontFamily:"'Sora',sans-serif",fontSize:"1.8rem",fontWeight:800}}>🛍️ Marketplace</h1>
              <SpeakBtn text="Buy beautiful handmade fabric products directly from rural women artisans. Every purchase supports a family!" lang={lang}/>
            </div>
            <p style={{fontSize:15,color:"#8B6355",marginBottom:24}}>Buy directly from rural women artisans. Every purchase supports a family! 🌱</p>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(230px,1fr))",gap:20}}>
              {products.map(p=>(
                <div key={p.id} className="card">
                  <div style={{height:130,background:p.userImage?"transparent":`linear-gradient(135deg,${p.color}33,${p.color}66)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:56,overflow:"hidden",position:"relative"}}>
                    {p.userImage?<img src={p.userImage} alt={p.name} style={{width:"100%",height:"100%",objectFit:"cover"}}/>:p.emoji}
                    <span style={{position:"absolute",top:10,left:10,background:p.color,color:"white",borderRadius:20,padding:"3px 10px",fontSize:10,fontWeight:800}}>{p.badge}</span>
                    {p.reviews===0&&<span style={{position:"absolute",top:10,right:10,background:"#228B22",color:"white",borderRadius:20,padding:"3px 10px",fontSize:10,fontWeight:800}}>NEW</span>}
                  </div>
                  <div style={{padding:16}}>
                    <h3 style={{fontFamily:"'Sora',sans-serif",fontSize:14,fontWeight:800,marginBottom:3,lineHeight:1.3}}>{p.name}</h3>
                    <p style={{fontSize:11,color:"#8B6355",marginBottom:8}}>by {p.seller}</p>
                    <p style={{fontSize:12,color:"#7D5548",fontStyle:"italic",marginBottom:10,lineHeight:1.5}}>{p.description?.slice(0,65)}…</p>
                    <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:12}}>
                      <span style={{color:"#F59E0B"}}>{"★".repeat(Math.round(p.rating||5))}</span>
                      <span style={{fontSize:12,color:"#8B6355",fontWeight:700}}>{(p.rating||5).toFixed(1)} ({p.reviews})</span>
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div>
                        <span style={{fontFamily:"'Sora',sans-serif",fontSize:19,fontWeight:800,color:"#C65D00"}}>₹{p.price}</span>
                        {p.original&&<span style={{fontSize:12,color:"#B0907A",textDecoration:"line-through",marginLeft:6}}>₹{p.original}</span>}
                      </div>
                      <div style={{display:"flex",gap:6}}>
                        <SpeakBtn text={`${p.name} by ${p.seller}. ${p.description} Price ${p.price} rupees.`} lang={lang} size="sm"/>
                        <button className="btn-p" style={{fontSize:11,padding:"7px 13px"}} onClick={()=>addToCart(p)}>Add 🛒</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ════════════════════ SELL ════════════════════ */}
        {page==="sell" && (
          <div className="fade-up">
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20}}>
              <h1 style={{fontFamily:"'Sora',sans-serif",fontSize:"1.8rem",fontWeight:800}}>💰 Sell Your Products</h1>
              <SpeakBtn text="List your handmade products here. Fill in details by voice or typing. AI will enhance your listing to attract more buyers!" lang={lang}/>
            </div>

            {/* Steps */}
            <div style={{display:"flex",gap:8,marginBottom:28,flexWrap:"wrap"}}>
              {[{n:1,l:"Details"},{n:2,l:"AI Enhance"},{n:3,l:"Live! 🎉"}].map(s=>(
                <div key={s.n} style={{display:"flex",alignItems:"center",gap:6}}>
                  <div style={{width:32,height:32,borderRadius:"50%",background:sellStep>=s.n?"#C65D00":"#E8DDD5",color:sellStep>=s.n?"white":"#8B6355",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Sora',sans-serif",fontSize:14,fontWeight:800}}>{sellStep>s.n?"✓":s.n}</div>
                  <span style={{fontSize:13,fontWeight:700,color:sellStep>=s.n?"#C65D00":"#8B6355"}}>{s.l}</span>
                  {s.n<3&&<span style={{color:"#E8DDD5",fontSize:18}}>→</span>}
                </div>
              ))}
            </div>

            {sellStep===3
              ? <div className="card" style={{padding:48,textAlign:"center"}}>
                  <div style={{fontSize:70,marginBottom:16}} className="float">🎉</div>
                  <h2 style={{fontFamily:"'Sora',sans-serif",fontSize:24,fontWeight:800,color:"#228B22",marginBottom:8}}>You're Live!</h2>
                  <p style={{fontSize:15,color:"#5D3A2A",marginBottom:24}}>Your product is now visible to thousands of buyers across India!</p>
                  <div style={{display:"flex",gap:12,justifyContent:"center",flexWrap:"wrap"}}>
                    <SpeakBtn text="Congratulations! Your product is now live on the marketplace. Buyers across India can see and purchase it!" lang={lang} style={{margin:"0 auto"}}/>
                    <button className="btn-p" onClick={()=>{setPage("market");setSellStep(1);setSellForm({name:"",material:"",price:"",seller:"",desc:""});setSellImg(null);setSellAI(null);}}>🛍️ View in Marketplace</button>
                    <button className="btn-s" onClick={()=>{setSellStep(1);setSellForm({name:"",material:"",price:"",seller:"",desc:""});setSellImg(null);setSellAI(null);}}>+ List Another</button>
                  </div>
                </div>
              : <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:28}} className="g2">
                  <div>
                    {/* Product photo */}
                    <div className="card" style={{padding:20,marginBottom:18}}>
                      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
                        <h3 style={{fontFamily:"'Sora',sans-serif",fontSize:15,fontWeight:800}}>📸 Product Photo</h3>
                        <SpeakBtn text="Upload a clear photo of your finished product. Good photo means more buyers!" lang={lang} size="sm"/>
                      </div>
                      <label className="upload-z" style={{display:"block"}}>
                        <input type="file" accept="image/*" style={{display:"none"}} onChange={async e=>{ if(e.target.files[0]){const b=await fileToB64(e.target.files[0]);setSellImg(b);toast("📸 Photo added!");} }}/>
                        {sellImg
                          ? <div><img src={sellImg} alt="" style={{width:"100%",maxHeight:160,objectFit:"cover",borderRadius:10}}/><p style={{fontSize:12,color:"#228B22",marginTop:6,fontWeight:700}}>✅ Product photo ready!</p></div>
                          : <div><div style={{fontSize:36,marginBottom:8}}>📷</div><p style={{fontSize:13,fontWeight:700,color:"#C65D00"}}>Upload product photo</p><p style={{fontSize:11,color:"#B0907A"}}>Clear photo = more buyers!</p></div>
                        }
                      </label>
                    </div>
                    {/* Form */}
                    <div className="card" style={{padding:22}}>
                      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
                        <h3 style={{fontFamily:"'Sora',sans-serif",fontSize:15,fontWeight:800}}>📝 Product Details</h3>
                        <SpeakBtn text="Fill in your product details. Use the mic buttons to speak each field in your language." lang={lang} size="sm"/>
                      </div>
                      <VoiceInput value={sellForm.name} onChange={v=>setSellForm(f=>({...f,name:v}))} placeholder="e.g. Floral Embroidered Handkerchief" lang={lang} label="Product Name *"/>
                      <VoiceInput value={sellForm.seller} onChange={v=>setSellForm(f=>({...f,seller:v}))} placeholder="e.g. Meena Devi, Tamil Nadu" lang={lang} label="Your Name & Location"/>
                      <VoiceInput value={sellForm.material} onChange={v=>setSellForm(f=>({...f,material:v}))} placeholder="e.g. Cotton, embroidery thread, beads" lang={lang} label="Materials Used"/>
                      <VoiceInput value={sellForm.price} onChange={v=>setSellForm(f=>({...f,price:v}))} placeholder="e.g. 280" lang={lang} label="Your Price (₹) *"/>
                      <VoiceInput value={sellForm.desc} onChange={v=>setSellForm(f=>({...f,desc:v}))} placeholder="Describe your product…" lang={lang} label="Description" multiline rows={2}/>
                      <button className="btn-p" style={{width:"100%",fontSize:14,marginTop:4}} onClick={enhanceSell} disabled={sellLoad||!sellForm.name}>
                        {sellLoad?"✨ Enhancing…":"🤖 AI Enhance My Listing →"}
                      </button>
                    </div>
                  </div>

                  {/* AI Preview */}
                  <div>
                    {sellAI
                      ? <div>
                          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
                            <h3 style={{fontFamily:"'Sora',sans-serif",fontSize:15,fontWeight:800}}>✨ AI-Enhanced Listing</h3>
                            <SpeakBtn text={`${sellAI.title}. ${sellAI.description}. ${sellAI.storyLine}`} lang={lang}/>
                          </div>
                          <div className="card" style={{padding:0,overflow:"hidden"}}>
                            <div style={{height:110,background:"linear-gradient(135deg,#7B9E6B33,#7B9E6B66)",display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden"}}>
                              {sellImg?<img src={sellImg} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:<span style={{fontSize:50}}>🌿</span>}
                            </div>
                            <div style={{padding:20}}>
                              <span style={{background:"#228B22",color:"white",borderRadius:20,padding:"3px 12px",fontSize:11,fontWeight:800,display:"inline-block",marginBottom:10}}>✅ AI Enhanced</span>
                              <h4 style={{fontFamily:"'Sora',sans-serif",fontSize:16,fontWeight:800,marginBottom:8}}>{sellAI.title}</h4>
                              <p style={{fontSize:13,color:"#5D3A2A",lineHeight:1.65,marginBottom:12}}>{sellAI.description}</p>
                              {sellAI.features?.map((f,i)=>(
                                <div key={i} style={{display:"flex",gap:8,marginBottom:5}}>
                                  <span style={{color:"#228B22",fontWeight:800}}>✓</span>
                                  <span style={{fontSize:13,color:"#5D3A2A"}}>{f}</span>
                                </div>
                              ))}
                              {sellAI.storyLine&&<p style={{fontSize:12,color:"#7D5548",fontStyle:"italic",margin:"10px 0",padding:"8px 12px",background:"#FFF8F0",borderRadius:10,borderLeft:"3px solid #C65D00"}}>"{sellAI.storyLine}"</p>}
                              <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:14}}>
                                {sellAI.tags?.map((tag,i)=><span key={i} style={{background:"#F0E8E0",color:"#8B4513",borderRadius:16,padding:"2px 10px",fontSize:11,fontWeight:700}}>#{tag}</span>)}
                              </div>
                              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",paddingTop:12,borderTop:"1px solid #F0E8E0"}}>
                                <span style={{fontFamily:"'Sora',sans-serif",fontSize:22,fontWeight:800,color:"#C65D00"}}>₹{sellForm.price}</span>
                                <button className="btn-p" onClick={publishProduct}>🚀 Publish!</button>
                              </div>
                            </div>
                          </div>
                        </div>
                      : <div className="card" style={{padding:48,textAlign:"center",border:"2px dashed #E8DDD5"}}>
                          <div style={{fontSize:56,marginBottom:14}} className="float">✨</div>
                          <h3 style={{fontFamily:"'Sora',sans-serif",fontSize:16,fontWeight:800,color:"#8B6355",marginBottom:8}}>AI Listing Preview</h3>
                          <p style={{fontSize:13,color:"#B0907A",lineHeight:1.65}}>Fill product details by voice or typing, then click "AI Enhance" to create a beautiful listing!</p>
                          <SpeakBtn text="Fill in your product name and price, then click AI Enhance. AI will write a beautiful listing that attracts more buyers!" lang={lang} style={{margin:"16px auto 0"}}/>
                        </div>
                    }
                  </div>
                </div>
            }
          </div>
        )}

        {/* ════════════════════ AI CHAT ════════════════════ */}
        {page==="chat" && (
          <div className="fade-up">
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
              <h1 style={{fontFamily:"'Sora',sans-serif",fontSize:"1.8rem",fontWeight:800}}>🤝 AI Friend</h1>
              <SpeakBtn text="Talk to your AI friend in your own language! Ask about fabric designs, embroidery techniques, pricing, or selling tips." lang={lang}/>
            </div>
            <p style={{fontSize:15,color:"#8B6355",marginBottom:24}}>Ask anything — fabric designs, craft techniques, pricing, selling tips — in {langName}!</p>
            <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:24}} className="g2">
              <div>
                <div style={{background:"linear-gradient(135deg,#E3F2FD,#E8F5E9)",border:"1.5px solid #90CAF9",borderRadius:14,padding:"12px 18px",marginBottom:18,display:"flex",alignItems:"center",gap:12}}>
                  <span style={{fontSize:22}}>🌐</span>
                  <div style={{flex:1}}>
                    <p style={{fontSize:13,fontWeight:800,color:"#1565C0"}}>Speak in your own language!</p>
                    <p style={{fontSize:12,color:"#1976D2"}}>हिंदी • தமிழ் • తెలుగు • ಕನ್ನಡ • മലയാളം • English</p>
                  </div>
                  <SpeakBtn text="AI understands all Indian languages. Ask in your language and get answers in your language!" lang={lang} size="sm"/>
                </div>
                <div className="card" style={{overflow:"hidden"}}>
                  <div style={{height:380,overflowY:"auto",padding:18,display:"flex",flexDirection:"column",gap:12}}>
                    {chatMsgs.map((m,i)=>(
                      <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start",gap:8,alignItems:"flex-end"}}>
                        {m.role==="assistant"&&<div style={{width:30,height:30,borderRadius:"50%",background:"linear-gradient(135deg,#C65D00,#8B4513)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0}}>🤝</div>}
                        <div className={m.role==="user"?"cb-u":"cb-a"}>{m.text}</div>
                        {m.role==="assistant"&&<SpeakBtn text={m.text} lang={lang} size="sm"/>}
                      </div>
                    ))}
                    {chatLoad&&<div style={{display:"flex",gap:8,alignItems:"center"}}><div style={{width:30,height:30,borderRadius:"50%",background:"linear-gradient(135deg,#C65D00,#8B4513)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>🤝</div><div className="cb-a">…</div></div>}
                    <div ref={chatEnd}/>
                  </div>
                  <div style={{borderTop:"1.5px solid #F0E8E0",padding:"14px 16px"}}>
                    {/* Big mic for chat */}
                    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12,background:"linear-gradient(135deg,#FFF8F0,#FFF3E0)",borderRadius:12,padding:"10px 14px",border:"1.5px solid #FFD4A0"}}>
                      <div style={{flex:1}}>
                        <p style={{fontSize:12,fontWeight:800,color:"#8B4513"}}>🎤 Press mic, ask your question in {langName}!</p>
                        <p style={{fontSize:11,color:"#C65D00"}}>AI listens and replies in your language</p>
                      </div>
                      <ChatMicBtn lang={lang} onResult={txt=>sendChat(txt)}/>
                    </div>
                    <div style={{display:"flex",gap:8}}>
                      <input value={chatInput} onChange={e=>setChatInput(e.target.value)}
                        onKeyDown={e=>{ if(e.key==="Enter"&&!e.shiftKey&&chatInput.trim()){e.preventDefault();sendChat(chatInput);} }}
                        placeholder={`Type in ${langName}…`}
                        style={{flex:1,padding:"10px 14px",border:"2px solid #E8DDD5",borderRadius:12,fontSize:13,outline:"none",fontFamily:"'DM Sans',sans-serif"}}/>
                      <button className="btn-p" style={{padding:"10px 18px",fontSize:13}} onClick={()=>{ if(chatInput.trim()) sendChat(chatInput); }} disabled={!chatInput.trim()||chatLoad}>
                        {chatLoad?"…":"Send →"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 style={{fontFamily:"'Sora',sans-serif",fontSize:14,fontWeight:800,marginBottom:12}}>💬 Quick Questions</h3>
                <div style={{display:"flex",flexDirection:"column",gap:8}}>
                  {[
                    "मुझे हैंडकेरचीफ पर फूल बनाने हैं, कैसे करूं?",
                    "How do I price my embroidered handkerchiefs?",
                    "What fabric design sells best online?",
                    "Which thread colours are most popular in India?",
                    "How to do block printing at home?",
                    "Tell me about natural dyes for fabric",
                  ].map((q,i)=>(
                    <button key={i} onClick={()=>sendChat(q)}
                      style={{background:"white",border:"1.5px solid #E8DDD5",borderRadius:12,padding:"9px 14px",fontSize:12,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",color:"#5D3A2A",fontWeight:600,textAlign:"left",transition:"all .2s"}}
                      onMouseOver={e=>{e.currentTarget.style.borderColor="#C65D00";e.currentTarget.style.background="#FFF8F0";}}
                      onMouseOut={e=>{e.currentTarget.style.borderColor="#E8DDD5";e.currentTarget.style.background="white";}}>
                      {q.slice(0,52)}{q.length>52?"…":""}
                    </button>
                  ))}
                </div>
                <div style={{marginTop:18,background:"linear-gradient(135deg,#E8F5E9,#F1F8E9)",borderRadius:14,padding:16,border:"1px solid #C8E6C9"}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                    <h4 style={{fontFamily:"'Sora',sans-serif",fontSize:13,fontWeight:800,color:"#2E7D32",flex:1}}>🌟 Success Stories</h4>
                    <SpeakBtn text="Meena from Tamil Nadu earns 12 thousand rupees per month from coconut crafts. Rani from West Bengal earns 9500 from jute bags. Kamla from Rajasthan earns 8000 from clay pottery." lang={lang} size="sm"/>
                  </div>
                  {[{n:"Meena, Tamil Nadu",e:"₹12,000/mo",i:"Embroidery"},{n:"Rani, West Bengal",e:"₹9,500/mo",i:"Block print"},{n:"Kamla, Rajasthan",e:"₹8,000/mo",i:"Tie-dye"}].map(s=>(
                    <div key={s.n} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:"1px solid rgba(0,0,0,.06)"}}>
                      <div><p style={{fontSize:12,fontWeight:700}}>{s.n}</p><p style={{fontSize:11,color:"#8B6355"}}>{s.i}</p></div>
                      <span style={{fontFamily:"'Sora',sans-serif",fontSize:13,fontWeight:800,color:"#228B22"}}>{s.e}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer style={{background:"#1A0E08",color:"rgba(255,255,255,.6)",padding:"28px 16px",textAlign:"center"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:10,marginBottom:8}}>
          <span style={{fontFamily:"'Sora',sans-serif",fontSize:17,fontWeight:800,color:"white"}}>🌿 WASTE2WEALTH</span>
          <SpeakBtn text="Waste2Wealth — Empowering rural women through fabric design, AI technology, and community." lang={lang} size="sm" style={{background:"rgba(255,255,255,.15)",color:"white"}}/>
        </div>
        <p style={{fontSize:13,marginBottom:6}}>Empowering rural women through craft, technology, and community</p>
        <p style={{fontSize:11,color:"rgba(255,255,255,.25)"}}>© 2025 Waste2Wealth — Gramin Vikas Initiative | AI-Powered Rural Development</p>
      </footer>
    </div>
  );
}