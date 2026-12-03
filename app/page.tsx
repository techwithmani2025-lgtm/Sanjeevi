"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Robot from "@/components/Robot";
import MessageText from "@/components/MessageText";
import { Bandage, FirstAidKit, Heart, Stethoscope, WaterDrop } from "@/components/Illustrations";

type Stage = "welcome" | "name" | "age" | "health" | "chat";
type Msg = { role: "user" | "bot"; text: string; sorry?: boolean; image?: string /* small thumbnail for display */ };
type Profile = { name: string; age: number; healthNotes: string };
type Conversation = { id: string; title: string; updatedAt: number; messages: Msg[] };

const STORAGE_KEY = "sanjeevi_profile_v1";
const HISTORY_PREFIX = "sanjeevi_history_v1:";
const MAX_CONVERSATIONS = 50;

const historyKey = (p: Profile) => `${HISTORY_PREFIX}${p.name.toLowerCase()}|${p.age}`;
const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

function loadHistory(p: Profile): Conversation[] {
  try {
    const raw = localStorage.getItem(historyKey(p));
    return raw ? (JSON.parse(raw) as Conversation[]) : [];
  } catch {
    return [];
  }
}

function formatWhen(ts: number) {
  const d = new Date(ts);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const yest = new Date(today);
  yest.setDate(today.getDate() - 1);
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (sameDay) return `Today, ${time}`;
  if (d.toDateString() === yest.toDateString()) return `Yesterday, ${time}`;
  return `${d.toLocaleDateString([], { day: "numeric", month: "short" })}, ${time}`;
}

const HEALTH_CHIPS = ["Asthma", "Allergies", "Diabetes", "Migraine", "Low BP / High BP", "Skin issues"];

/** Shrink a photo in the browser so uploads stay small and fast. Returns a JPEG data URL. */
function resizeImage(file: File, maxSide: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("no canvas"));
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };
    img.src = url;
  });
}

const SUGGESTIONS = [
  "I have a headache 🤕",
  "How to treat a small cut? 🩹",
  "What to do for a minor burn? 🔥",
  "I feel feverish 🤒",
  "Tips for better sleep 😴",
  "Exam stress help 📚",
];

export default function Home() {
  const [stage, setStage] = useState<Stage>("welcome");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [profile, setProfile] = useState<Profile>({ name: "", age: 0, healthNotes: "" });
  const [profileId, setProfileId] = useState<string | null>(null);
  const [chips, setChips] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState<{ profile: Profile; id: string | null } | null>(null);
  const [history, setHistory] = useState<Conversation[]>([]);
  const [convId, setConvId] = useState<string>("");
  const [showHistory, setShowHistory] = useState(false);
  const chatStartRef = useRef(0); // index where the real health chat begins (after onboarding)
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<{ full: string; thumb: string } | null>(null);
  const [photoError, setPhotoError] = useState("");

  // Returning user?
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSaved(JSON.parse(raw));
    } catch {}
  }, []);

  // Save the current chat into history once the user has asked something
  useEffect(() => {
    if (stage !== "chat" || !convId || !profile.name) return;
    const chatMsgs = messages.slice(chatStartRef.current);
    const firstQ = chatMsgs.find((m) => m.role === "user");
    if (!firstQ) return;
    setHistory((prev) => {
      const conv: Conversation = {
        id: convId,
        title: firstQ.text.slice(0, 60),
        updatedAt: Date.now(),
        messages: chatMsgs,
      };
      const next = [conv, ...prev.filter((c) => c.id !== convId)].slice(0, MAX_CONVERSATIONS);
      try {
        localStorage.setItem(historyKey(profile), JSON.stringify(next));
      } catch {}
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, stage]);

  useEffect(() => {
    if (stage !== "welcome" && !loading) inputRef.current?.focus();
  }, [stage, loading]);

  const botSay = (text: string, delay = 500) =>
    new Promise<void>((resolve) => {
      setLoading(true);
      setTimeout(() => {
        setLoading(false);
        setMessages((m) => [...m, { role: "bot", text }]);
        resolve();
      }, delay);
    });

  const start = async () => {
    setStage("name");
    setMessages([]);
    await botSay("Hi there! 👋 I'm **Sanju**, your friendly health robot from Sanjeevi. I can help with first aid and everyday health questions.");
    await botSay("First, what's your name?", 600);
  };

  const continueAsSaved = async () => {
    if (!saved) return;
    setProfile(saved.profile);
    setProfileId(saved.id);
    setHistory(loadHistory(saved.profile));
    setConvId(newId());
    setStage("chat");
    chatStartRef.current = 0;
    setMessages([]);
    await botSay(`Welcome back, **${saved.profile.name}**! 😊 How are you feeling today?`);
  };

  const finishOnboarding = async (p: Profile) => {
    setProfile(p);
    let id: string | null = null;
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(p),
      });
      const data = await res.json();
      id = data.id ?? null;
    } catch {}
    setProfileId(id);
    setHistory(loadHistory(p));
    setConvId(newId());
    setMessages((m) => {
      chatStartRef.current = m.length;
      return m;
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ profile: p, id }));
    } catch {}
    setStage("chat");
    await botSay(`Hi **${p.name}**! 😊 How are you today?`, 500);
    await botSay("You can ask me anything about health, like a headache, a small cut, a fever, or how to sleep better. Tap an idea below or type your question.", 700);
  };

  const onPickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoError("");
    if (!file.type.startsWith("image/")) {
      setPhotoError("Please choose a photo (JPG or PNG).");
      return;
    }
    try {
      const [full, thumb] = await Promise.all([resizeImage(file, 1280, 0.85), resizeImage(file, 320, 0.7)]);
      setPhoto({ full, thumb });
      inputRef.current?.focus();
    } catch {
      setPhotoError("Sorry, I couldn't open that photo. Try another one.");
    }
  };

  const askHealth = async (question: string, image?: { full: string; thumb: string }) => {
    const next: Msg[] = [...messages, { role: "user", text: question, ...(image ? { image: image.thumb } : {}) }];
    setMessages(next);
    setPhoto(null);
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          profileId,
          messages: next
            .slice(chatStartRef.current)
            .map(({ role, text, image: img }) => ({ role, text: img ? `[Sent a photo] ${text}` : text })),
          image: image?.full,
        }),
      });
      const data = await res.json();
      setMessages((m) => [
        ...m,
        { role: "bot", text: data.reply ?? data.error ?? "Something went wrong.", sorry: !!data.outOfScope || !res.ok },
      ]);
    } catch {
      setMessages((m) => [...m, { role: "bot", text: "I couldn't connect. Please check your internet and try again.", sorry: true }]);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const value = input.trim();
    if (loading) return;

    if (stage === "chat" && photo) {
      setInput("");
      askHealth(value || "What is this medicine? 💊", photo);
      return;
    }
    if (!value) return;

    if (stage === "name") {
      const name = value.replace(/[^\p{L}\p{M}\s.'-]/gu, "").trim().slice(0, 30);
      if (!name) return;
      setInput("");
      setMessages((m) => [...m, { role: "user", text: name }]);
      setProfile((p) => ({ ...p, name }));
      setStage("age");
      await botSay(`Nice to meet you, **${name}**! 🎉 How old are you?`);
      return;
    }

    if (stage === "age") {
      submitAge(value);
      return;
    }

    if (stage === "health") {
      submitHealth(value);
      return;
    }

    if (stage === "chat") {
      setInput("");
      askHealth(value);
    }
  };

  const submitAge = async (value: string) => {
    const age = parseInt(value, 10);
    setInput("");
    setMessages((m) => [...m, { role: "user", text: value }]);
    if (!Number.isFinite(age) || age < 3 || age > 120) {
      await botSay("Hmm, that doesn't look like an age. Please type a number, like **14**.");
      return;
    }
    setProfile((p) => ({ ...p, age }));
    setStage("health");
    await botSay("Got it! Do you have any health issues I should know about? Tap any that apply, type your own, or choose **None**.");
  };

  const submitHealth = async (typed: string) => {
    const all = [...chips, ...(typed ? [typed.slice(0, 150)] : [])];
    const notes = all.join(", ");
    setInput("");
    setMessages((m) => [...m, { role: "user", text: notes || "None" }]);
    await finishOnboarding({ ...profile, healthNotes: notes });
  };

  const newChat = async () => {
    if (loading) return;
    setShowHistory(false);
    chatStartRef.current = 0;
    setConvId(newId());
    setMessages([]);
    await botSay(`New chat! 😊 What would you like to ask, **${profile.name}**?`, 400);
  };

  const openConversation = (c: Conversation) => {
    if (loading) return;
    chatStartRef.current = 0;
    setConvId(c.id);
    setMessages(c.messages);
    setShowHistory(false);
  };

  const deleteConversation = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((c) => c.id !== id);
      try {
        localStorage.setItem(historyKey(profile), JSON.stringify(next));
      } catch {}
      return next;
    });
    if (id === convId) newChat();
  };

  const resetAll = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    setSaved(null);
    setProfile({ name: "", age: 0, healthNotes: "" });
    setProfileId(null);
    setChips([]);
    setMessages([]);
    setHistory([]);
    setConvId("");
    setShowHistory(false);
    chatStartRef.current = 0;
    setStage("welcome");
  };

  /* ---------------- WELCOME SCREEN ---------------- */
  if (stage === "welcome") {
    return (
      <main className="welcome">
        <div className="floaters" aria-hidden="true">
          <span className="f f1"><FirstAidKit /></span>
          <span className="f f2"><Bandage /></span>
          <span className="f f3"><Heart /></span>
          <span className="f f4"><Stethoscope /></span>
          <span className="f f5"><WaterDrop /></span>
        </div>

        <div className="welcome-card">
          <Robot mood="wave" size={150} />
          <h1>
            San<span>jeevi</span>
          </h1>
          <p className="tagline">Your friendly robot helper for first aid &amp; everyday health questions.</p>

          <div className="feature-row">
            <div className="feature"><FirstAidKit size={34} /><span>First aid</span></div>
            <div className="feature"><Heart size={34} /><span>Common issues</span></div>
            <div className="feature"><WaterDrop size={34} /><span>Healthy habits</span></div>
          </div>

          {saved ? (
            <div className="btn-col">
              <button className="btn primary" onClick={continueAsSaved}>
                Continue as {saved.profile.name} →
              </button>
              <button className="btn ghost" onClick={() => { resetAll(); start(); }}>
                I'm someone new
              </button>
            </div>
          ) : (
            <button className="btn primary big" onClick={start}>
              Let's start 🚀
            </button>
          )}

          <p className="fine">
            Sanju gives general health info, not a doctor's advice. In an emergency, call <b>108</b> or <b>112</b>.
          </p>
        </div>
      </main>
    );
  }

  /* ---------------- CHAT (onboarding + health chat) ---------------- */
  const placeholder =
    stage === "name" ? "Type your name…" : stage === "age" ? "Type your age…" : stage === "health" ? "Something else? (optional)" : "Ask a health question…";

  const stepIndex = stage === "name" ? 1 : stage === "age" ? 2 : stage === "health" ? 3 : 4;
  const lastBot = [...messages].reverse().find((m) => m.role === "bot");
  const headerMood = loading ? "think" : lastBot?.sorry ? "sorry" : "happy";

  return (
    <main className="chat-page">
      <header className="chat-header">
        <div className="brand">
          <Robot mood={headerMood} size={44} />
          <div>
            <strong>Sanju</strong>
            <small>{loading ? "thinking…" : "online · health helper"}</small>
          </div>
        </div>
        {stage !== "chat" ? (
          <div className="steps" aria-label={`Step ${stepIndex} of 3`}>
            {[1, 2, 3].map((s) => (
              <span key={s} className={s <= stepIndex ? "dot on" : "dot"} />
            ))}
          </div>
        ) : (
          <div className="header-actions">
            <button className="btn tiny ghost" onClick={() => setShowHistory(true)} title="Past chats">
              🕘 History{history.length ? ` (${history.length})` : ""}
            </button>
            <button className="btn tiny primary" onClick={newChat} disabled={loading} title="Start a new chat">
              ＋ New chat
            </button>
          </div>
        )}
      </header>

      <section className="messages">
        {messages.map((m, i) => (
          <div key={i} className={`row ${m.role}`}>
            {m.role === "bot" && (
              <div className="avatar">
                <Robot mood={m.sorry ? "sorry" : "happy"} size={34} />
              </div>
            )}
            <div className={`bubble ${m.role} ${m.sorry ? "sorry" : ""}`}>
              {m.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="msg-photo" src={m.image} alt="Photo sent to Sanju" />
              )}
              <MessageText text={m.text} />
            </div>
          </div>
        ))}

        {loading && (
          <div className="row bot">
            <div className="avatar"><Robot mood="think" size={34} /></div>
            <div className="bubble bot typing"><span /><span /><span /></div>
          </div>
        )}

        {stage === "health" && !loading && (
          <div className="chips">
            {HEALTH_CHIPS.map((c) => (
              <button
                key={c}
                className={chips.includes(c) ? "chip on" : "chip"}
                onClick={() => setChips((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]))}
              >
                {chips.includes(c) ? "✓ " : ""}{c}
              </button>
            ))}
          </div>
        )}

        {stage === "age" && !loading && (
          <div className="chips">
            {[8, 10, 12, 14, 16, 18, 21, 25].map((a) => (
              <button key={a} className="chip" onClick={() => submitAge(String(a))}>
                {a}
              </button>
            ))}
          </div>
        )}

        {stage === "chat" && !loading && messages.slice(chatStartRef.current).every((m) => m.role === "bot") && (
          <div className="chips">
            {SUGGESTIONS.map((s) => (
              <button key={s} className="chip" onClick={() => askHealth(s)}>
                {s}
              </button>
            ))}
            <button className="chip photo-chip" onClick={() => fileRef.current?.click()}>
              📷 Scan a medicine
            </button>
          </div>
        )}
        <div ref={endRef} />
      </section>

      {showHistory && (
        <div className="drawer-backdrop" onClick={() => setShowHistory(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="Chat history">
            <div className="drawer-head">
              <strong>🕘 Past chats</strong>
              <button className="btn tiny ghost" onClick={() => setShowHistory(false)} aria-label="Close">
                ✕
              </button>
            </div>
            <button className="btn primary drawer-new" onClick={newChat} disabled={loading}>
              ＋ New chat
            </button>
            {history.length === 0 ? (
              <div className="drawer-empty">
                <Robot mood="think" size={70} />
                <p>No past chats yet. Ask Sanju a question and it will show up here!</p>
              </div>
            ) : (
              <ul className="conv-list">
                {history.map((c) => (
                  <li key={c.id} className={c.id === convId ? "conv active" : "conv"}>
                    <button className="conv-open" onClick={() => openConversation(c)}>
                      <span className="conv-title">{c.title}</span>
                      <span className="conv-meta">
                        {formatWhen(c.updatedAt)} · {(() => {
                          const n = c.messages.filter((m) => m.role === "user").length;
                          return `${n} question${n === 1 ? "" : "s"}`;
                        })()}
                      </span>
                    </button>
                    <button
                      className="conv-del"
                      onClick={() => deleteConversation(c.id)}
                      aria-label="Delete this chat"
                      title="Delete"
                    >
                      🗑
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="drawer-foot">
              <span>Chats are saved on this device.</span>
              <button className="btn tiny ghost" onClick={resetAll}>↺ Switch user</button>
            </div>
          </aside>
        </div>
      )}

      {stage === "chat" && (photo || photoError) && (
        <div className="photo-tray">
          {photo ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.thumb} alt="Selected medicine photo" />
              <div className="photo-tray-text">
                <strong>Photo ready 💊</strong>
                <span>Add a question (optional) and press send.</span>
              </div>
              <button className="btn tiny ghost" onClick={() => setPhoto(null)} aria-label="Remove photo">
                ✕
              </button>
            </>
          ) : (
            <span className="photo-error">{photoError}</span>
          )}
        </div>
      )}

      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPickPhoto} />

      <form className="composer" onSubmit={onSubmit}>
        {stage === "health" ? (
          <>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={placeholder}
              maxLength={150}
              disabled={loading}
            />
            <button
              type="button"
              className="btn primary"
              disabled={loading}
              onClick={() => submitHealth(input.trim())}
            >
              {chips.length || input.trim() ? "Continue" : "None"}
            </button>
          </>
        ) : (
          <>
            {stage === "chat" && (
              <button
                type="button"
                className="btn photo-btn"
                onClick={() => fileRef.current?.click()}
                disabled={loading}
                aria-label="Add a photo of a medicine"
                title="Scan a medicine"
              >
                📷
              </button>
            )}
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={photo ? "Ask about this medicine (optional)…" : placeholder}
              inputMode={stage === "age" ? "numeric" : "text"}
              maxLength={stage === "chat" ? 800 : 30}
              disabled={loading}
            />
            <button type="submit" className="btn primary send" disabled={loading || (!input.trim() && !photo)} aria-label="Send">
              ➤
            </button>
          </>
        )}
      </form>
      <p className="fine chat-fine">General info only, not medical advice · Emergency: 108 / 112</p>
    </main>
  );
}
