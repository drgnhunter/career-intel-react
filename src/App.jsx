  import React, { useEffect, useMemo, useRef, useState } from "react";
  import {
    Activity, ArrowDownRight, ArrowUpRight, BriefcaseBusiness, Building2,
    CheckCircle2, ChevronDown, CircleHelp, Command, ExternalLink, Filter,
    FileText, FileUp, Globe2, LayoutDashboard, Link2, LoaderCircle, Menu, MessageSquare,
    Search, Send, Settings2, ShieldCheck, Sparkles, Target, TrendingUp,
    Users, X, UploadCloud, Trash2
  } from "lucide-react";

  const API_URL = "http://127.0.0.1:8000/api/agent/chat/";

  const sampleJobs = [
    { title: "Junior Software Engineer", company: "D HELP HUB", location: "Colombo, Sri Lanka", source: "ITPro", status: "Verified", date: "Recently listed", skills: ["JavaScript", "React", "PHP"], url: "https://itpro.lk/job/15833/junior-software-engineers-at-d-help-hub-private-limited/" },
    { title: "Junior Software Developer", company: "Eight5 / Client", location: "Colombo, Hybrid", source: "Eight5", status: "Verified", date: "Recently listed", skills: ["Node.js", "React", "TypeScript"], url: "https://eight5.lk/jobs/ded9021a-494f-40cf-9447-b4ceb001020b" },
    { title: "Junior Software Engineer (.NET)", company: "People's Bank", location: "Sri Lanka", source: "Emprego", status: "Discovered", date: "Date not confirmed", skills: ["C#", ".NET"], url: "https://emprego.com/jobs/junior-software-engineer-net-9313be39-75a1-4e60-b9c6-8cb456d8b68d" }
  ];

  const starterPrompts = [
    "Find 10 Junior Software Engineer vacancies in Sri Lanka.",
    "Compare Junior Data Analyst jobs in Sri Lanka and globally.",
    "What skills are most requested for Machine Learning Engineers?"
  ];

  function Badge({ children, tone = "neutral" }) {
    return <span className={`badge ${tone}`}>{children}</span>;
  }

  // The CV API may return skills as strings or as structured objects.
  // Keep rendering resilient to either representation.
  function getSkillName(skill, fallback = "Unnamed skill") {
    if (typeof skill === "string") return skill.trim() || fallback;
    if (skill && typeof skill === "object") {
      const candidate = skill.name || skill.skill || skill.skill_name ||
        skill.technology || skill.technology_name || skill.label || skill.value;
      return typeof candidate === "string" ? candidate.trim() || fallback : fallback;
    }
    return fallback;
  }

  function getSkillConfidence(skill) {
    if (!skill || typeof skill !== "object") return null;
    const value = skill.confidence || skill.level || skill.evidence_level;
    if (!value || String(value).toLowerCase() === "unspecified") return null;
    return String(value);
  }

  function getSkillEvidence(skill) {
    if (!skill || typeof skill !== "object") return null;
    return skill.evidence || skill.description || skill.context || null;
  }

  function countJobStatuses(jobs = []) {
    const counts = { discovered: 0, verified: 0, analysed: 0 };
    for (const job of jobs) {
      const status = String(job?.status || "").toUpperCase();
      if (status === "DISCOVERED") counts.discovered += 1;
      else if (status === "VERIFIED") counts.verified += 1;
      else if (status === "ANALYSED") counts.analysed += 1;
    }
    return counts;
  }

  function App() {
    const [active, setActive] = useState("Overview");
    const [query, setQuery] = useState("");
    const [messages, setMessages] = useState([
      { role: "assistant", text: "Hi! I'm CareerIntel AI. Ask me to discover vacancies, analyse skill demand, or compare job markets. I'll send your request to your connected Azure AI Foundry agent." }
    ]);
    const [loading, setLoading] = useState(false);
    const [apiStatus, setApiStatus] = useState("Not tested");
    const [conversationId, setConversationId] = useState("");
    const [showMobileNav, setShowMobileNav] = useState(false);
    const [cvFile, setCvFile] = useState(null);
    const [cvStatus, setCvStatus] = useState("");
    const [cvUploading, setCvUploading] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [cvAnalysis, setCvAnalysis] = useState(null);
    const [cvRecordId, setCvRecordId] = useState(null);
    const [showCvProfile, setShowCvProfile] = useState(false);
    const [showVacanciesModal, setShowVacanciesModal] = useState(false);

    const [matchData, setMatchData] = useState(null);
    const [matching, setMatching] = useState(false);
    const [matchError, setMatchError] = useState("");


    // Keep the latest chat message visible as the conversation grows.
    const messagesEndRef = useRef(null);

    useEffect(() => {
      messagesEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }, [messages, loading]);

    // Close the candidate profile with Escape and prevent background scrolling.
    useEffect(() => {
      if (!showCvProfile && !showVacanciesModal) return;
      const handleKeyDown = (event) => {
        if (event.key === "Escape") {
          setShowCvProfile(false);
          setShowVacanciesModal(false);
        }
      };
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = previousOverflow;
        window.removeEventListener("keydown", handleKeyDown);
      };
    }, [showCvProfile, showVacanciesModal]);

    const nav = [
      { name: "Overview", icon: LayoutDashboard },
      { name: "Job discovery", icon: Search },
      { name: "Skill intelligence", icon: TrendingUp },
      { name: "CV matching", icon: FileText },
      { name: "AI assistant", icon: MessageSquare }
    ];

    const sendMessage = async (value = query) => {
      const text = value.trim();
      if (!text || loading) return;
      setMessages(prev => [...prev, { role: "user", text }]);
      setQuery("");
      setActive("AI assistant");
      setLoading(true);
      try {
        const response = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text, conversation_id: conversationId || undefined })
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.error || `Request failed (${response.status})`);
        }
        if (data.conversation_id) setConversationId(data.conversation_id);
        setApiStatus("Connected");
        setMessages(prev => [...prev, { role: "assistant", text: data.reply || "The agent returned an empty response." }]);
      } catch (error) {
        setApiStatus("Connection issue");
        setMessages(prev => [...prev, {
          role: "assistant",
          text: `I couldn't reach the Django API. Make sure the backend is running at ${API_URL}. Details: ${error.message}`
        }]);
      } finally {
        setLoading(false);
      }
    };

    const pageTitle = active === "Overview" ? "Market intelligence overview" : active;

    const chooseCv = (file) => {
      setCvStatus("");
      if (!file) return;
      const allowed = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
      const extensionOk = /\\.(pdf|docx)$/i.test(file.name);
      if (!allowed.includes(file.type) && !extensionOk) {
        setCvFile(null);
        setCvStatus("Please select a PDF or DOCX file.");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setCvFile(null);
        setCvStatus("The file is larger than 10 MB. Please choose a smaller CV.");
        return;
      }
      setCvFile(file);
    };

    const uploadCv = async () => {
      if (!cvFile || cvUploading) return;
      setCvUploading(true);
      setCvStatus("");
      try {
        const form = new FormData();
        form.append("cv", cvFile);
        const response = await fetch("http://127.0.0.1:8000/api/cv/upload/", {
          method: "POST",
          body: form
        });
        const data = await response.json();
        if (!response.ok || data.success === false) {
          const detail = data.error || data.detail || data.message || `Upload failed (${response.status})`;
          throw new Error(detail);
        }
        if (data.analysis) {
          setCvAnalysis(data.analysis);
          setCvRecordId(data.id ?? null);
        } else {
          setCvAnalysis(null);
          setCvRecordId(data.id ?? null);
        }
        setCvStatus(data.message || "CV uploaded successfully.");
        setCvFile(null);
      } catch (error) {
        setCvStatus(`Upload could not be completed: ${error.message}. Check that the Django CV upload endpoint is configured.`);
      } finally {
        setCvUploading(false);
      }
    };


    const runCvMatching = async () => {
      if (!cvRecordId || matching) return;
      setMatching(true);
      setMatchError("");
      setMatchData(null);
      try {
        const response = await fetch(
          `http://127.0.0.1:8000/api/cv/${cvRecordId}/job-match/`,
          { method: "POST", headers: { "Content-Type": "application/json" } }
        );
        const data = await response.json();
        if (!response.ok || data.success === false) {
          throw new Error(data.error || data.message || `Matching failed (${response.status})`);
        }
        const report = data.report || data.match_report || {};
        const finalJobs = Array.isArray(data.jobs) ? data.jobs : [];
        const finalCounts = countJobStatuses(finalJobs);
        const jobResults = Array.isArray(report.job_results)
          ? report.job_results
          : Array.isArray(data.job_results)
            ? data.job_results
            : Array.isArray(report.matches)
              ? report.matches
              : [];
        const individualScores = jobResults
          .map((job) => Number(job.match_percentage))
          .filter((score) => Number.isFinite(score) && score >= 0 && score <= 100);
        const calculatedAverage = individualScores.length
          ? Number((individualScores.reduce((sum, score) => sum + score, 0) / individualScores.length).toFixed(1))
          : null;
        setMatchData({
          ...report,
          jobs: finalJobs,
          job_results: jobResults,
          counts: finalCounts,
          job_count_analysed: finalCounts.analysed,
          overall_match_percentage: report.overall_match_percentage ?? data.overall_match_percentage ?? calculatedAverage,
          overall_match_is_average: report.overall_match_percentage == null && data.overall_match_percentage == null && calculatedAverage != null,
          marketScope: data.market_scope || "",
          candidateLocation: data.candidate_location || "",
          limitations: [
            ...(Array.isArray(report.limitations) ? report.limitations : []),
            ...(Array.isArray(data.limitations) ? data.limitations : []),
          ].filter((item, index, all) => all.indexOf(item) === index),
        });
      } catch (error) {
        setMatchError(error.message || "CV matching failed.");
      } finally {
        setMatching(false);
      }
    };

    return (
      <div className="app-shell">
        <aside className={`sidebar ${showMobileNav ? "mobile-open" : ""}`}>
          <div className="brand">
            <div className="brand-mark"><Activity size={21} /></div>
            <div><strong>CareerIntel<span>AI</span></strong><small>JOB MARKET INTELLIGENCE</small></div>
            <button className="icon-btn mobile-close" onClick={() => setShowMobileNav(false)}><X size={18}/></button>
          </div>
          <div className="workspace-label">WORKSPACE</div>
          <div className="workspace"><div className="workspace-avatar">CI</div><div><b>CareerIntel Workspace</b><small>Personal workspace</small></div><ChevronDown size={15}/></div>
          <nav>
            {nav.map(item => {
              const Icon = item.icon;
              return <button key={item.name} className={`nav-item ${active === item.name ? "active" : ""}`} onClick={() => { setActive(item.name); setShowMobileNav(false); }}>
                <Icon size={18}/><span>{item.name}</span>{item.name === "AI assistant" && <span className="nav-live"/>}
              </button>;
            })}
          </nav>
          <div className="sidebar-bottom">
            <div className="source-card">
              <div className="source-card-icon"><ShieldCheck size={17}/></div>
              <b>Evidence-first analysis</b>
              <p>Only analysed job descriptions contribute to skill-demand statistics.</p>
            </div>
            <button className="nav-item"><Settings2 size={18}/><span>Settings</span></button>
            <div className="profile"><div className="profile-avatar">U</div><div><b>Your workspace</b><small>Developer preview</small></div><ChevronDown size={15}/></div>
          </div>
        </aside>

        <main className="main">
          <header className="topbar">
            <button className="icon-btn menu-btn" onClick={() => setShowMobileNav(true)}><Menu size={20}/></button>
            <div className="breadcrumb">CareerIntel AI <span>/</span> <b>{active}</b></div>
            <div className="top-actions">
              <div className={`connection ${apiStatus === "Connected" ? "online" : ""}`}><span className="connection-dot"/>{apiStatus === "Connected" ? "Agent connected" : "Agent not tested"}</div>
              <button className="help-btn"><CircleHelp size={17}/><span>Help</span></button>
            </div>
          </header>

          <div className="content">
            {active !== "AI assistant" && <div className="page-heading">
              <div><div className="eyebrow"><Sparkles size={14}/> CAREERINTEL WORKSPACE</div><h1>{pageTitle}</h1><p>Discover opportunities. Understand demand. Plan your next move.</p></div>
              <button className="primary-btn" onClick={() => setActive("AI assistant")}><Sparkles size={16}/> Ask CareerIntel</button>
            </div>}

            {active === "Overview" && <>
              <section className="hero-panel">
                <div className="hero-copy">
                  <Badge tone="purple">AI-POWERED JOB MARKET RESEARCH</Badge>
                  <h2>Turn job listings into<br/><em>career intelligence.</em></h2>
                  <p>Search across job markets, identify in-demand skills, and make evidence-based career decisions with your AI research agent.</p>
                  <div className="hero-actions"><button className="white-btn" onClick={() => setActive("Job discovery")}><Search size={16}/> Explore jobs</button><button className="ghost-btn" onClick={() => setActive("AI assistant")}>Talk to the agent <ArrowUpRight size={15}/></button></div>
                </div>
                <div className="hero-art">
                  <div className="orbit orbit-one"/><div className="orbit orbit-two"/>
                  <div className="art-core"><Sparkles size={35}/><span>AI</span></div>
                  <div className="float-card float-top"><span className="float-icon green"><TrendingUp size={15}/></span><div><b>Market signals</b><small>Skills & demand</small></div></div>
                  <div className="float-card float-bottom"><span className="float-icon blue"><BriefcaseBusiness size={15}/></span><div><b>Job discovery</b><small>Multi-source research</small></div></div>
                </div>
              </section>

              <div className="section-head"><div><h3>Workspace snapshot</h3><p>Sample interface data — live analytics are not connected yet.</p></div><Badge>Preview data</Badge></div>
              <section className="stats-grid">
                <Stat icon={BriefcaseBusiness} label="Vacancies discovered" value="—" note="Awaiting job ingestion" color="blue"/>
                <Stat icon={ShieldCheck} label="Verified vacancies" value="—" note="Awaiting verification" color="green"/>
                <Stat icon={TrendingUp} label="Skills tracked" value="—" note="Awaiting skill extraction" color="purple"/>
                <Stat icon={Globe2} label="Markets covered" value="2" note="Sri Lanka & global target" color="orange"/>
              </section>

              <div className="dashboard-grid">
                <section className="panel recent-panel">
                  <div className="panel-head"><div><h3>Example vacancy records</h3><p>Previously discussed examples, not a live search result.</p></div><button className="text-btn" onClick={() => setActive("Job discovery")}>View all <ArrowUpRight size={14}/></button></div>
                  <JobTable jobs={sampleJobs.slice(0,2)}/>
                </section>
                <section className="panel agent-panel">
                  <div className="panel-head"><div><h3>CareerIntel assistant</h3><p>Your Foundry agent is connected through Django.</p></div><span className="agent-pulse"/></div>
                  <div className="agent-welcome"><div className="assistant-avatar"><Sparkles size={19}/></div><div><b>What would you like to research?</b><p>Start with a job title and target market. The agent can use defaults for optional filters.</p></div></div>
                  <div className="prompt-list">{starterPrompts.slice(0,2).map(p => <button key={p} onClick={() => {setActive("AI assistant"); sendMessage(p);}}>{p}<ArrowUpRight size={14}/></button>)}</div>
                  <button className="secondary-btn full" onClick={() => setActive("AI assistant")}>Open AI assistant <MessageSquare size={15}/></button>
                </section>
              </div>
              <div className="footnote"><ShieldCheck size={15}/> Evidence policy: discovered, verified and analysed vacancies are tracked separately. Market percentages require full descriptions.</div>
            </>}

            {active === "Job discovery" && <section className="panel discovery-panel">
              <div className="panel-head"><div><h3>Job discovery</h3><p>Ask the connected agent to search for vacancies. Results appear in the conversation until job storage is implemented.</p></div><Badge tone="purple">Agent-powered</Badge></div>
              <div className="search-builder">
                <label>What role are you looking for?</label>
                <div className="search-input"><Search size={18}/><input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && sendMessage(`Find 20 ${query} vacancies in Sri Lanka. Use default search settings.`)} placeholder="e.g. Junior Software Engineer in Sri Lanka"/><button onClick={() => sendMessage(`Find 20 ${query} vacancies in Sri Lanka. Use default search settings.`)} disabled={!query.trim() || loading}>{loading ? <LoaderCircle className="spin" size={16}/> : "Search jobs"}</button></div>
                <div className="filter-row"><span><Globe2 size={14}/> Sri Lanka</span><span><Users size={14}/> Any experience</span><span><BriefcaseBusiness size={14}/> All employment types</span><span><Filter size={14}/> 20 vacancies default</span></div>
              </div>
              <div className="section-head compact"><div><h3>Example listings</h3><p>These are reference examples from earlier testing, not current availability.</p></div></div>
              <JobTable jobs={sampleJobs}/>
            </section>}

            {active === "CV matching" && <div className="cv-page">
              <section className="panel cv-intro">
                <div className="eyebrow"><Sparkles size={14}/> CANDIDATE INTELLIGENCE</div>
                <h2>Turn your CV into a career advantage.</h2>
                <p>Upload your resume to prepare for skills extraction, vacancy matching and a personalised learning roadmap.</p>
                <div className="cv-privacy"><ShieldCheck size={16}/> Your CV contains personal information. Upload it only to your own trusted local CareerIntel environment.</div>
              </section>
              <section className="panel upload-panel">
                <div className="panel-head"><div><h3>Upload your CV</h3><p>Supported formats: PDF and DOCX · Maximum file size: 10 MB</p></div><Badge tone="purple">CV intake</Badge></div>
                <label
                  className={`drop-zone ${dragging ? "dragging" : ""}`}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); chooseCv(e.dataTransfer.files?.[0]); }}
                >
                  <input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => chooseCv(e.target.files?.[0])}/>
                  <div className="upload-icon"><UploadCloud size={25}/></div>
                  <b>Drag and drop your CV here</b>
                  <span>or <u>browse files</u> from your computer</span>
                  <small>PDF or DOCX · Up to 10 MB</small>
                </label>
                {cvFile && <div className="selected-file"><div className="file-icon"><FileText size={18}/></div><div><b>{cvFile.name}</b><small>{(cvFile.size / 1024 / 1024).toFixed(2)} MB · Ready to upload</small></div><button className="icon-btn" onClick={() => setCvFile(null)} aria-label="Remove selected file"><Trash2 size={17}/></button></div>}
                {cvStatus && <div className={`upload-status ${cvStatus.startsWith("Upload could") || cvStatus.startsWith("Please") || cvStatus.startsWith("The file") ? "error" : "success"}`}>{cvStatus}</div>}
                <div className="upload-actions"><span><ShieldCheck size={14}/> No CV is sent until you click upload.</span><button className="primary-btn" disabled={!cvFile || cvUploading} onClick={uploadCv}>{cvUploading ? <LoaderCircle className="spin" size={15}/> : <FileUp size={15}/>} {cvUploading ? "Uploading..." : "Upload CV"}</button></div>
              </section>

              {cvAnalysis && (
                <section className="panel cv-profile-summary" style={{ padding: "20px 24px", marginTop: "20px" }}>
                  <div className="panel-head" style={{ alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
                    <div>
                      <div className="eyebrow"><Users size={14} /> CANDIDATE PROFILE</div>
                      <h3 style={{ margin: "8px 0 4px" }}>AI-generated candidate profile</h3>
                      <p style={{ margin: 0 }}>
                        {cvAnalysis.candidate_name || "Candidate profile"}
                        {cvRecordId ? ` · Record #${cvRecordId}` : ""}
                      </p>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <Badge tone="green">Analysed</Badge>
                      <button className="primary-btn" onClick={() => setShowCvProfile(true)}>
                        <Users size={15} /> View candidate profile
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {cvAnalysis && showCvProfile && (
                <div
                  className="cv-profile-modal-backdrop"
                  role="presentation"
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget) setShowCvProfile(false);
                  }}
                  style={{
                    position: "fixed", inset: 0, zIndex: 1000,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    padding: "24px", background: "rgba(19, 24, 39, 0.58)",
                    backdropFilter: "blur(5px)",
                  }}
                >
                  <section
                    className="panel cv-profile-modal"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="cv-profile-modal-title"
                    style={{
                      width: "min(100%, 1000px)", maxHeight: "min(88vh, 900px)",
                      overflow: "hidden", display: "flex", flexDirection: "column",
                      padding: 0, boxShadow: "0 24px 80px rgba(15, 23, 42, 0.28)",
                    }}
                  >
                    <div className="cv-profile-modal-header" style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      gap: "16px", padding: "20px 24px",
                      borderBottom: "1px solid var(--border, #e5e7eb)", flexShrink: 0,
                    }}>
                      <div>
                        <div className="eyebrow"><Sparkles size={14} /> CANDIDATE INTELLIGENCE</div>
                        <h3 id="cv-profile-modal-title" style={{ margin: "7px 0 3px" }}>AI-generated candidate profile</h3>
                        <p style={{ margin: 0, fontSize: "13px", color: "var(--muted, #8b95a7)" }}>
                          Extracted from your uploaded CV{cvRecordId ? ` · Record #${cvRecordId}` : ""}. Review details for accuracy.
                        </p>
                      </div>
                      <button className="icon-btn" type="button" onClick={() => setShowCvProfile(false)}
                        aria-label="Close candidate profile" title="Close" style={{ flexShrink: 0 }}>
                        <X size={20} />
                      </button>
                    </div>

                    <div className="cv-profile-modal-content" style={{ overflowY: "auto", padding: "24px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px", flexWrap: "wrap" }}>
                        <div>
                          <h2 style={{ margin: "0 0 6px" }}>{cvAnalysis.candidate_name || "Candidate profile"}</h2>
                          <p style={{ margin: 0, color: "var(--muted, #8b95a7)" }}>
                            {[cvAnalysis.location, cvAnalysis.years_experience != null ? `${cvAnalysis.years_experience} years stated/estimated experience` : null].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <Badge tone="green">Analysed</Badge>
                      </div>

                      {cvAnalysis.professional_summary && <div style={{ marginTop: "24px" }}>
                        <h4>Professional summary</h4>
                        <p style={{ lineHeight: 1.7 }}>{cvAnalysis.professional_summary}</p>
                      </div>}

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "24px", marginTop: "24px" }}>
                        <div>
                          <h4>Technical skills ({cvAnalysis.technical_skills?.length || 0})</h4>
                          {(Array.isArray(cvAnalysis.technical_skills) ? cvAnalysis.technical_skills : []).map((skill, index) => {
                            const skillName = getSkillName(skill);
                            const confidence = getSkillConfidence(skill);
                            const evidence = getSkillEvidence(skill);
                            return <div key={`${skillName}-${index}`} style={{ padding: "10px 0", borderBottom: "1px solid var(--border, #e5e7eb)" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                                <strong>{skillName}</strong>
                                {confidence && <Badge tone={confidence.toLowerCase() === "high" ? "green" : confidence.toLowerCase() === "medium" ? "amber" : "neutral"}>{confidence} confidence</Badge>}
                              </div>
                              {evidence && <p style={{ margin: "5px 0 0", fontSize: "12px", color: "var(--muted, #8b95a7)", lineHeight: 1.5 }}>{evidence}</p>}
                            </div>;
                          })}
                        </div>
                        <div>
                          <h4>Soft skills ({cvAnalysis.soft_skills?.length || 0})</h4>
                          {(Array.isArray(cvAnalysis.soft_skills) ? cvAnalysis.soft_skills : []).map((skill, index) => {
                            const skillName = getSkillName(skill, "Unnamed soft skill");
                            const evidence = getSkillEvidence(skill);
                            return <div key={`${skillName}-${index}`} style={{ padding: "10px 0", borderBottom: "1px solid var(--border, #e5e7eb)" }}>
                              <strong>{skillName}</strong>
                              {evidence && <p style={{ margin: "5px 0 0", fontSize: "12px", color: "var(--muted, #8b95a7)", lineHeight: 1.5 }}>{evidence}</p>}
                            </div>;
                          })}
                        </div>
                      </div>

                      <div style={{ marginTop: "24px" }}>
                        <h4>Education</h4>
                        {(cvAnalysis.education || []).length ? cvAnalysis.education.map((item, index) => (
                          <div key={index} style={{ padding: "10px 0", borderBottom: "1px solid var(--border, #e5e7eb)" }}>
                            <strong>{item.degree || item.qualification || item.programme || "Qualification not specified"}</strong>
                            <p style={{ margin: "4px 0 0", color: "var(--muted, #8b95a7)" }}>{[item.institution, item.dates || item.year].filter(Boolean).join(" · ")}</p>
                            {item.evidence && <p style={{ margin: "5px 0 0", fontSize: "12px", color: "var(--muted, #8b95a7)" }}>{item.evidence}</p>}
                          </div>
                        )) : <p>No education details were extracted.</p>}
                      </div>

                      <div style={{ marginTop: "24px" }}>
                        <h4>Projects ({cvAnalysis.projects?.length || 0})</h4>
                        {(cvAnalysis.projects || []).length ? cvAnalysis.projects.map((project, index) => (
                          <div key={index} style={{ padding: "12px 0", borderBottom: "1px solid var(--border, #e5e7eb)" }}>
                            <strong>{project.name}</strong>
                            <p style={{ lineHeight: 1.6 }}>{project.description}</p>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                              {(Array.isArray(project.technologies) ? project.technologies
                                : typeof project.technologies === "string" ? project.technologies.split(",").map(value => value.trim()).filter(Boolean)
                                : project.technologies && typeof project.technologies === "object" ? Object.values(project.technologies) : []
                              ).map((technology, i) => <Badge key={i}>
                                {typeof technology === "string" ? technology : technology?.name || technology?.technology || technology?.skill || JSON.stringify(technology)}
                              </Badge>)}
                            </div>
                          </div>
                        )) : <p>No projects were extracted.</p>}
                      </div>

                      <div style={{ marginTop: "24px" }}>
                        <h4>Tools and technologies</h4>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "7px" }}>
                          {(cvAnalysis.tools_and_technologies || []).map((tool, index) => <Badge key={index} tone="purple">
                            {typeof tool === "string" ? tool : tool.name || tool.tool || JSON.stringify(tool)}
                          </Badge>)}
                        </div>
                      </div>

                      <div style={{ marginTop: "24px" }}>
                        <h4>Certifications</h4>
                        {(cvAnalysis.certifications || []).length ? <ul>{cvAnalysis.certifications.map((item, index) => <li key={index}>
                          {typeof item === "string" ? item : [item.name, item.issuer, item.year, item.date, item.evidence].filter(Boolean).join(" · ") || JSON.stringify(item)}
                        </li>)}</ul> : <p>No certifications were extracted.</p>}
                      </div>

                      {(cvAnalysis.missing_or_unclear_information || []).length > 0 && <div style={{ marginTop: "24px", padding: "14px", borderRadius: "10px", background: "rgba(217, 158, 57, 0.10)" }}>
                        <h4 style={{ marginTop: 0 }}>Missing or unclear information</h4>
                        <ul style={{ marginBottom: 0 }}>
                          {cvAnalysis.missing_or_unclear_information.map((item, index) => <li key={index}>
                            {typeof item === "string" ? item : item.description || item.message || item.name || JSON.stringify(item)}
                          </li>)}
                        </ul>
                      </div>}
                    </div>
                  </section>
                </div>
              )}

              {/* CV JOB MATCHING DASHBOARD */}
              <section className="panel" style={{ padding: "24px", marginTop: "20px" }}>
                <div className="panel-head" style={{ alignItems: "center", flexWrap: "wrap", gap: "14px" }}>
                  <div>
                    <div className="eyebrow"><Target size={14} /> CANDIDATE INTELLIGENCE</div>
                    <h3>CV-to-job matching</h3>
                    <p>Compare your CV against analysed vacancies and identify your skill gaps.</p>
                  </div>
                  <button className="primary-btn" onClick={runCvMatching} disabled={!cvRecordId || matching}>
                    {matching ? <><LoaderCircle className="spin" size={16} /> Analysing...</> : <><Target size={16} /> Run CV matching</>}
                  </button>
                </div>
                {!cvRecordId && <div className="upload-status error">Upload your CV first to enable job matching.</div>}
                {matchError && <div className="upload-status error">{matchError}</div>}
                {matching && <div style={{ padding: "30px 10px", textAlign: "center" }}><LoaderCircle className="spin" size={30} style={{ marginBottom: "12px" }} /><h4>Analysing your job matches</h4><p style={{ color: "var(--muted, #8b95a7)" }}>Comparing your CV evidence with analysed vacancy requirements. This may take a little while.</p></div>}
                {matchData && !matching && (
                  <div style={{ marginTop: "24px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "14px" }}>
                      <div className="stat-card"><div className="stat-label">{matchData.overall_match_is_average ? "Average job match" : "Overall match"}</div><div className="stat-value">{matchData.overall_match_percentage != null ? `${matchData.overall_match_percentage}%` : "N/A"}</div><div className="stat-note">{matchData.overall_match_is_average ? `Simple average of ${matchData.job_results.length} individual scores` : "Based on analysed vacancies"}</div></div>
                      <div className="stat-card"><div className="stat-label">Jobs analysed</div><div className="stat-value">{matchData.job_count_analysed ?? 0}</div><div className="stat-note">Full descriptions compared</div></div>
                      <div className="stat-card"><div className="stat-label">Jobs discovered</div><div className="stat-value">{matchData.counts?.discovered ?? 0}</div><div className="stat-note">Awaiting verification</div></div>
                      <div className="stat-card"><div className="stat-label">Jobs verified</div><div className="stat-value">{matchData.counts?.verified ?? 0}</div><div className="stat-note">Awaiting full analysis</div></div>
                    </div>
                    <div style={{ marginTop: "18px", padding: "14px", borderRadius: "10px", background: "var(--surface-secondary, rgba(128,128,128,.08))" }}>
                      <strong>Search scope</strong><p style={{ margin: "5px 0 0", color: "var(--muted, #8b95a7)" }}>{matchData.marketScope || "Not specified"}{matchData.candidateLocation ? ` · ${matchData.candidateLocation}` : ""}</p>
                    </div>
                    <div className="panel" style={{ marginTop: "22px", padding: "18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", flexWrap: "wrap" }}>
                      <div>
                        <h4 style={{ margin: "0 0 5px" }}>Vacancies found ({matchData.jobs.length})</h4>
                        <p style={{ margin: 0, color: "var(--muted, #8b95a7)", fontSize: "13px" }}>
                          Review discovered, verified and analysed vacancies. Only analysed vacancies contribute to skill-demand calculations.
                        </p>
                      </div>
                      <button className="primary-btn" onClick={() => setShowVacanciesModal(true)}>
                        <BriefcaseBusiness size={15} /> View all vacancies
                      </button>
                    </div>

                    {showVacanciesModal && (
                      <div
                        className="cv-profile-modal-backdrop"
                        role="presentation"
                        onMouseDown={(event) => {
                          if (event.target === event.currentTarget) setShowVacanciesModal(false);
                        }}
                        style={{
                          position: "fixed", inset: 0, zIndex: 1000,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          padding: "24px", background: "rgba(19, 24, 39, 0.58)",
                          backdropFilter: "blur(5px)",
                        }}
                      >
                        <section
                          className="panel cv-profile-modal"
                          role="dialog"
                          aria-modal="true"
                          aria-labelledby="vacancies-modal-title"
                          style={{
                            width: "min(100%, 1050px)", maxHeight: "min(88vh, 900px)",
                            overflow: "hidden", display: "flex", flexDirection: "column",
                            padding: 0, boxShadow: "0 24px 80px rgba(15, 23, 42, 0.28)",
                          }}
                        >
                          <div className="cv-profile-modal-header" style={{
                            display: "flex", alignItems: "center", justifyContent: "space-between",
                            gap: "16px", padding: "20px 24px",
                            borderBottom: "1px solid var(--border, #e5e7eb)", flexShrink: 0,
                          }}>
                            <div>
                              <div className="eyebrow"><BriefcaseBusiness size={14} /> JOB DISCOVERY</div>
                              <h3 id="vacancies-modal-title" style={{ margin: "7px 0 3px" }}>Vacancies found ({matchData.jobs.length})</h3>
                              <p style={{ margin: 0, fontSize: "13px", color: "var(--muted, #8b95a7)" }}>
                                Browse the vacancy evidence returned for this CV.
                              </p>
                            </div>
                            <button className="icon-btn" type="button" onClick={() => setShowVacanciesModal(false)}
                              aria-label="Close vacancies" title="Close" style={{ flexShrink: 0 }}>
                              <X size={20} />
                            </button>
                          </div>
                          <div className="cv-profile-modal-content" style={{ overflowY: "auto", padding: "24px" }}>
                            <p style={{ color: "var(--muted, #8b95a7)", fontSize: "13px", marginTop: 0 }}>
                              Discovery status is separate from CV comparison. Only analysed vacancies are used for skill-demand calculations.
                            </p>
                            <div style={{ display: "grid", gap: "10px" }}>
                              {matchData.jobs.map((job, index) => {
                                const status = String(job.status || "DISCOVERED").toUpperCase();
                                const tone = status === "ANALYSED" ? "green" : status === "VERIFIED" ? "blue" : "amber";
                                const url = job.listing_url || job.url || job.source_url || job.linkedin_url;
                                return (
                                  <div key={`${job.company || "company"}-${job.title || "role"}-${index}`}
                                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", padding: "14px", border: "1px solid var(--border, #e5e7eb)", borderRadius: "12px" }}>
                                    <div style={{ minWidth: 0, flex: "1 1 260px" }}>
                                      <strong>{job.title || "Untitled vacancy"}</strong>
                                      <div style={{ color: "var(--muted, #8b95a7)", fontSize: "13px", marginTop: "4px" }}>
                                        {job.company || "Company not specified"}{job.location ? ` · ${job.location}` : ""}
                                      </div>
                                      {job.source && <small style={{ color: "var(--muted, #8b95a7)" }}>{job.source}</small>}
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                      <Badge tone={tone}>{status}</Badge>
                                      {url && <a href={url} target="_blank" rel="noreferrer">Source <ExternalLink size={12} /></a>}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </section>
                      </div>
                    )}

                    {matchData.summary && <div style={{ marginTop: "22px" }}><h4>Match summary</h4><p style={{ lineHeight: 1.7 }}>{matchData.summary}</p></div>}
                    {matchData.message && <div className="upload-status">{matchData.message}</div>}
                    <div style={{ marginTop: "24px" }}>
                      <h4>Individual job comparisons</h4>
                      {(matchData.job_results || []).length === 0 ? <p style={{ color: "var(--muted, #8b95a7)" }}>No individual job comparisons are available yet. Make sure at least one vacancy has status ANALYSED.</p> : (
                        <div style={{ display: "grid", gap: "14px" }}>
                          {matchData.job_results.map((job, index) => (
                            <div key={`${job.company || "job"}-${index}`} style={{ border: "1px solid var(--border, #303746)", borderRadius: "12px", padding: "18px" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}><div><strong>{job.title || "Untitled vacancy"}</strong><p style={{ margin: "5px 0", color: "var(--muted, #8b95a7)" }}>{job.company || "Company not specified"}</p></div><Badge tone="purple">{job.match_percentage != null ? `${job.match_percentage}% match` : "Score unavailable"}</Badge></div>
                              {Array.isArray(job.matched_requirements) && Array.isArray(job.weak_evidence) && job.matched_requirements.some((item) => job.weak_evidence.includes(item)) && <div className="upload-status error">Data quality warning: one or more requirements appear in both matched and weak-evidence categories.</div>}
                              <div style={{ marginTop: "16px" }}><h5>Matched requirements</h5><SkillList items={job.matched_requirements} tone="green" /></div>
                              <div style={{ marginTop: "14px" }}><h5>Weak evidence</h5><SkillList items={job.weak_evidence} tone="amber" /></div>
                              <div style={{ marginTop: "14px" }}><h5>Not demonstrated</h5><SkillList items={job.not_demonstrated} tone="neutral" /></div>
                              {(job.listing_url || job.linkedin_url) && <a href={job.listing_url || job.linkedin_url} target="_blank" rel="noreferrer" style={{ display: "inline-flex", gap: "6px", alignItems: "center", marginTop: "14px" }}>Open vacancy <ExternalLink size={13} /></a>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ marginTop: "26px" }}>
                      <h4>Skill intelligence</h4><p style={{ color: "var(--muted, #8b95a7)" }}>Skill demand is calculated from analysed vacancies only.</p>
                      {(matchData.skills || []).length === 0 ? <p>No skill comparison data returned.</p> : (
                        <div style={{ display: "grid", gap: "10px" }}>
                          {matchData.skills.map((skill, index) => {
                            const demand = Number.isFinite(Number(skill.jobs_requiring)) && matchData.job_count_analysed > 0
                              ? (Number(skill.jobs_requiring) / matchData.job_count_analysed) * 100
                              : skill.demand_percentage ?? null;
                            const status = String(skill.cv_status || "").toLowerCase();
                            const tone = status === "matched" ? "green" : status === "weak evidence" || status === "weak_evidence" ? "amber" : "neutral";
                            return <div key={`${skill.name || "skill"}-${index}`} style={{ padding: "13px", border: "1px solid var(--border, #303746)", borderRadius: "10px" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}><strong>{skill.name || "Unnamed skill"}</strong><Badge tone={tone}>{skill.cv_status || "Not specified"}</Badge></div>
                              <p style={{ margin: "7px 0", fontSize: "13px", color: "var(--muted, #8b95a7)" }}>Required by {skill.jobs_requiring ?? 0} of {matchData.job_count_analysed ?? 0} analysed jobs</p>
                              {demand != null && <div style={{ height: "7px", background: "var(--border, #303746)", borderRadius: "10px", overflow: "hidden" }}><div style={{ width: `${Math.max(0, Math.min(100, demand))}%`, height: "100%", background: "#4c9be8", borderRadius: "10px" }} /></div>}
                              {skill.cv_evidence && <p style={{ margin: "8px 0 0", fontSize: "12px", color: "var(--muted, #8b95a7)" }}>CV evidence: {skill.cv_evidence}</p>}
                              {skill.priority && <small>Priority: {skill.priority}</small>}
                            </div>;
                          })}
                        </div>
                      )}
                    </div>
                    <div style={{ marginTop: "26px" }}><h4>Recommended improvements</h4>{(matchData.cv_improvements || []).length === 0 ? <p>No CV improvement recommendations returned.</p> : <ul style={{ lineHeight: 1.9 }}>{matchData.cv_improvements.map((item, index) => <li key={index}>{typeof item === "string" ? item : item.recommendation || item.description || JSON.stringify(item)}</li>)}</ul>}</div>
                    <div style={{ marginTop: "22px" }}><h4>Recommended portfolio projects</h4>{(matchData.recommended_projects || []).length === 0 ? <p>No portfolio project recommendations returned.</p> : <div style={{ display: "grid", gap: "10px" }}>{matchData.recommended_projects.map((project, index) => <div key={index} style={{ padding: "14px", border: "1px solid var(--border, #303746)", borderRadius: "10px" }}><strong>{typeof project === "string" ? project : project.name || project.title || "Recommended project"}</strong>{typeof project === "object" && project.description && <p>{project.description}</p>}</div>)}</div>}</div>
                    {(matchData.limitations || []).length > 0 && <div style={{ marginTop: "22px", padding: "14px", borderRadius: "10px", background: "rgba(217, 158, 57, 0.10)" }}><h4>Analysis limitations</h4><ul>{matchData.limitations.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
                  </div>
                )}
              </section>

              <div className="cv-next-grid">
                <div className="panel cv-next"><div className="cv-next-icon"><Target size={18}/></div><b>Job matching</b><p>Compare your verified CV skills with analysed job requirements.</p><Badge>Next stage</Badge></div>
                <div className="panel cv-next"><div className="cv-next-icon"><TrendingUp size={18}/></div><b>Skill gap analysis</b><p>Identify missing mandatory and preferred skills for target roles.</p><Badge>Next stage</Badge></div>
                <div className="panel cv-next"><div className="cv-next-icon"><Sparkles size={18}/></div><b>Learning roadmap</b><p>Generate a practical plan based on real market demand.</p><Badge>Next stage</Badge></div>
              </div>
            </div>}

            {active === "Skill intelligence" && <div className="dashboard-grid intelligence-grid">
              <section className="panel empty-state"><div className="empty-icon"><TrendingUp size={25}/></div><h3>Skill intelligence is ready for data</h3><p>Once the backend stores analysed job descriptions and their evidence-backed skills, this page can show demand percentages, mandatory versus preferred skills, and comparisons by country and seniority.</p><button className="primary-btn" onClick={() => {setActive("AI assistant"); setQuery("Analyse the skills required for Junior Software Engineer jobs in Sri Lanka.");}}>Ask for a skill analysis <ArrowUpRight size={15}/></button></section>
              <section className="panel methodology"><div className="panel-head"><div><h3>Analysis methodology</h3><p>How CareerIntel calculates skill demand</p></div><ShieldCheck size={18} color="#43c99a"/></div>
                <div className="method-step"><b>01</b><div><strong>Discover</strong><p>Collect relevant public vacancy records and source URLs.</p></div></div>
                <div className="method-step"><b>02</b><div><strong>Verify</strong><p>Confirm title, employer, location and original posting.</p></div></div>
                <div className="method-step"><b>03</b><div><strong>Analyse</strong><p>Extract skills only from accessible full descriptions and retain evidence.</p></div></div>
                <div className="formula">Skill demand = analysed vacancies mentioning skill ÷ total analysed vacancies × 100</div>
              </section>
            </div>}

            {active === "AI assistant" && <section className="chat-layout" style={{ height: "calc(100vh - 120px)", minHeight: "420px", minWidth: 0 }}>
              <div className="chat-main panel" style={{ display: "flex", flexDirection: "column", minHeight: 0, height: "100%", overflow: "hidden" }}>
                <div className="chat-header"><div className="assistant-avatar"><Sparkles size={19}/></div><div><b>CareerIntel AI</b><small><span className="tiny-dot"/> Connected to your Django API</small></div><Badge tone="green">Foundry agent</Badge></div>
                <div className="messages" style={{ flex: "1 1 0%", minHeight: 0, overflowY: "auto", overflowX: "hidden", overscrollBehavior: "contain" }}>
                  {messages.map((m,i) => <div key={i} className={`message-row ${m.role}`}><div className={`message-avatar ${m.role}`}>{m.role === "assistant" ? <Sparkles size={15}/> : "U"}</div><div className="message-bubble">{m.text.split("\n").map((line,j)=><React.Fragment key={j}>{line}{j < m.text.split("\n").length-1 && <br/>}</React.Fragment>)}</div></div>)}
                  {loading && <div className="message-row assistant"><div className="message-avatar assistant"><Sparkles size={15}/></div><div className="message-bubble typing"><span/><span/><span/></div></div>}
                  <div ref={messagesEndRef} />
                </div>
                <div className="composer" style={{ flexShrink: 0 }}>
                  <div className="composer-input"><textarea value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}}} placeholder="Ask about jobs, skills, or career opportunities..." rows="2"/><button className="send-btn" onClick={()=>sendMessage()} disabled={!query.trim()||loading}>{loading?<LoaderCircle className="spin" size={17}/>:<Send size={17}/>}</button></div>
                  <div className="composer-foot"><span><Command size={12}/> Enter to send · Shift + Enter for new line</span><span>Responses are generated by your Foundry agent</span></div>
                </div>
              </div>
              <aside className="chat-side">
                <section className="panel side-panel"><div className="side-title"><Sparkles size={16}/><b>Suggested prompts</b></div>{starterPrompts.map(p=><button className="suggestion" key={p} onClick={()=>sendMessage(p)}>{p}<ArrowUpRight size={14}/></button>)}</section>
                <section className="panel side-panel"><div className="side-title"><Activity size={16}/><b>Connection</b></div><div className="status-line"><span className="status-dot"/><div><b>Django API</b><small>{apiStatus === "Connected" ? "Responding successfully" : "http://127.0.0.1:8000"}</small></div></div><div className="status-line"><span className="status-dot muted"/><div><b>Conversation</b><small>{conversationId ? conversationId.slice(0,22)+"…" : "New conversation on each request (current backend)"}</small></div></div><div className="side-note">Your current Django view creates a new Foundry conversation for each message. Conversation continuity will need a small backend update.</div></section>
                <section className="panel side-panel"><div className="side-title"><ShieldCheck size={16}/><b>Evidence standards</b></div><p className="small-copy">Only full job descriptions should count towards skill-demand percentages. Search snippets are discovery evidence, not complete analysis.</p></section>
              </aside>
            </section>}
          </div>
        </main>
      </div>
    );
  }

  function Stat({icon:Icon,label,value,note,color}) {
    return <div className="stat-card"><div className={`stat-icon ${color}`}><Icon size={18}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>;
  }

  function JobTable({jobs}) {
    return <div className="job-list">{jobs.map((job,i)=><div className="job-row" key={i}><div className="company-logo">{job.company.slice(0,1)}</div><div className="job-main"><b>{job.title}</b><span><Building2 size={12}/> {job.company} <i>·</i> <Globe2 size={12}/> {job.location}</span><div className="skill-tags">{job.skills.map(s=><span key={s}>{s}</span>)}</div></div><div className="job-meta"><Badge tone={job.status === "Verified" ? "green" : "amber"}>{job.status}</Badge><small>{job.source} · {job.date}</small><a href={job.url} target="_blank" rel="noreferrer">Open source <ExternalLink size={12}/></a></div></div>)}</div>;
  }



  function SkillList({ items, tone = "neutral" }) {
    if (!Array.isArray(items) || items.length === 0) {
      return <p style={{ fontSize: "13px", color: "var(--muted, #8b95a7)" }}>None reported.</p>;
    }
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: "7px" }}>
        {items.map((item, index) => {
          const label = typeof item === "string" ? item : item.name || item.skill || item.requirement || item.label || JSON.stringify(item);
          return <Badge key={`${label}-${index}`} tone={tone}>{label}</Badge>;
        })}
      </div>
    );
  }

  export default App;

