import React, { useEffect, useState, useRef } from "react";
export default function AttendanceApp() {
  const COMPANY = "ACME EXCELLENT MANAGEMENT PVT. LTD.";
  const TEAM = "AGRA TEAM";

  const [userId, setUserId] = useState(
    () => localStorage.getItem("attendance_user") || "emp_001"
  );
  const [name, setName] = useState(
    () => localStorage.getItem("attendance_name") || "Gaurav"
  );
  const [checkedIn, setCheckedIn] = useState(false);
  const [log, setLog] = useState([]);
  const watchIdRef = useRef(null);
  const [leaderMode, setLeaderMode] = useState(false);
  const [leaderAuth, setLeaderAuth] = useState(
    () => localStorage.getItem("acme_leader_auth") === "1"
  );
  const [employees, setEmployees] = useState({});

  useEffect(() => {
    localStorage.setItem("attendance_user", userId);
    localStorage.setItem("attendance_name", name);
  }, [userId, name]);

  function pushEvent(event) {
    setLog((prevLog) => {
      const newLog = [event, ...prevLog].slice(0, 200);
      return newLog;
    });
    setEmployees((prev) => {
      const copy = { ...prev };
      const existing = copy[event.userId] || {};
      copy[event.userId] = {
        userId: event.userId,
        name: event.name,
        isLeader: existing.isLeader || false,
        checkedIn:
          event.type === "checkin" ||
          (existing && existing.checkedIn && event.type === "location"),
        lastSeen: event.timestamp,
        lastLocation: event.location || existing?.lastLocation || null,
      };
      return copy;
    });
  }

  async function handleCheckIn() {
    if (!navigator.geolocation) {
      alert("Geolocation not supported in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const event = {
          type: "checkin",
          userId,
          name,
          timestamp: new Date().toISOString(),
          location: {
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          },
        };
        pushEvent(event);
        setCheckedIn(true);
        watchIdRef.current = navigator.geolocation.watchPosition(
          (p) => {
            const locEvent = {
              type: "location",
              userId,
              name,
              timestamp: new Date().toISOString(),
              location: {
                lat: p.coords.latitude,
                lon: p.coords.longitude,
                accuracy: p.coords.accuracy,
              },
            };
            pushEvent(locEvent);
          },
          (err) => console.warn("watchPosition error", err),
          { enableHighAccuracy: true, maximumAge: 5 * 60 * 1000, timeout: 20000 }
        );
      },
      (err) => {
        alert("Unable to get location: " + err.message);
      },
      { enableHighAccuracy: true, timeout: 20000 }
    );
  }

  function handleCheckOut() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    if (hours < 17 || (hours === 17 && minutes === 0)) {
      alert("Check-out only allowed after 5:00 PM.");
      return;
    }
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    const event = { type: "checkout", userId, name, timestamp: new Date().toISOString() };
    pushEvent(event);
    setCheckedIn(false);
  }

  function mockAddEmployee(id, nm) {
    setEmployees((prev) => ({
      ...prev,
      [id]: {
        userId: id,
        name: nm,
        checkedIn: false,
        lastSeen: null,
        lastLocation: null,
        isLeader: false,
      },
    }));
  }

  function promoteToLeader(id) {
    setEmployees(prev => {
      if (!prev[id]) return prev;
      return { ...prev, [id]: { ...prev[id], isLeader: true } };
    });
  }
  function demoteLeader(id) {
    setEmployees(prev => {
      if (!prev[id]) return prev;
      return { ...prev, [id]: { ...prev[id], isLeader: false } };
    });
  }

  function leaderLogin() {
    const stored = localStorage.getItem("acme_leader_pass") || "leader123";
    const entered = window.prompt("Enter leader passcode:");
    if (!entered) return;
    if (entered === stored) {
      setLeaderAuth(true);
      localStorage.setItem("acme_leader_auth", "1");
      alert("Leader authenticated.");
    } else {
      alert("Wrong passcode.");
    }
  }
  function leaderLogout() {
    setLeaderAuth(false);
    localStorage.removeItem("acme_leader_auth");
  }
  function changeLeaderPass() {
    const current = localStorage.getItem("acme_leader_pass") || "leader123";
    const oldp = window.prompt("Enter current passcode:");
    if (oldp !== current) { alert("Incorrect current passcode."); return; }
    const np = window.prompt("Enter new leader passcode (min 4 chars):");
    if (!np || np.length < 4) { alert("Passcode too short."); return; }
    localStorage.setItem("acme_leader_pass", np);
    alert("Leader passcode updated.");
  }

  return (
    <div>
      <div className="header">
        <div style={{fontSize:18, fontWeight:700}}>{COMPANY}</div>
        <div className="small">{TEAM} — Attendance</div>
      </div>

      <div className="card" style={{marginBottom:12}}>
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
          <div>
            <div className="small">Your ID</div>
            <input value={userId} onChange={e=>setUserId(e.target.value)} />
          </div>
          <div>
            <div className="small">Name</div>
            <input value={name} onChange={e=>setName(e.target.value)} />
          </div>
          <div>
            {checkedIn ? (
              <button className="btn" onClick={handleCheckOut}>Check-out</button>
            ) : (
              <button className="btn" onClick={handleCheckIn}>Check-in</button>
            )}
          </div>
          <div style={{marginLeft:8}}>
            {!leaderAuth ? (
              <button className="btn-outline" onClick={leaderLogin}>Leader Login</button>
            ) : (
              <div style={{display:"flex", gap:8}}>
                <button className="btn-outline" onClick={leaderLogout}>Leader Logout</button>
                <button className="btn-outline" onClick={changeLeaderPass}>Change Pass</button>
              </div>
            )}
          </div>
        </div>
        <div className="small" style={{marginTop:8}}>
          Check-in captures live location only while checked-in. Check-out stops location capture. Check-out blocked before 5:00 PM.
        </div>
      </div>

      <div style={{display:"flex", gap:16, flexDirection: "column"}}>
        <div className="card" style={{flex:2}}>
          <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
            <div style={{fontWeight:600}}>Activity Log</div>
            <div className="small">{log.length} events</div>
          </div>
          <div className="log" style={{marginTop:8}}>
            {log.length===0 && <div className="small">No events yet.</div>}
            {log.map((e,i)=>(
              <div key={i} style={{borderBottom:"1px solid #f3f4f6", paddingTop:8, paddingBottom:8}}>
                <div className="small">{new Date(e.timestamp).toLocaleString()}</div>
                <div><strong>{e.name}</strong> — {e.type}</div>
                {e.location && <div className="small">Lat: {e.location.lat.toFixed(5)}, Lon: {e.location.lon.toFixed(5)}, acc: {e.location.accuracy}m</div>}
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{flex:1}}>
          <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
            <div style={{fontWeight:600}}>Leader Dashboard</div>
            <div>
              {leaderAuth && <label style={{fontSize:12}}><input type="checkbox" checked={leaderMode} onChange={e=>setLeaderMode(e.target.checked)} /> Leader view</label>}
            </div>
          </div>

          {!leaderAuth && <div className="small" style={{marginTop:8}}>Login as leader to manage employees.</div>}

          {leaderAuth && (
            <div style={{marginTop:8}}>
              <button className="btn-outline" onClick={()=>mockAddEmployee(`emp_${Object.keys(employees).length+2}`, `Emp ${Object.keys(employees).length+2}`)}>Add mock employee</button>
              <div className="log" style={{marginTop:8}}>
                {Object.values(employees).length===0 && <div className="small">No employees yet.</div>}
                {Object.values(employees).map(emp=>(
                  <div key={emp.userId} style={{borderBottom:"1px solid #f3f4f6", paddingTop:8, paddingBottom:8}}>
                    <div style={{display:"flex", justifyContent:"space-between"}}>
                      <div>
                        <div style={{fontWeight:600}}>{emp.name} <span className="badge">{emp.userId}</span>{emp.isLeader && <span className="badge" style={{background:"#d1fae5", color:"#065f46", marginLeft:6}}>Leader</span>}</div>
                        <div className="small">{emp.checkedIn ? "Checked-in" : "Checked-out"}</div>
                      </div>
                      <div className="small" style={{textAlign:"right"}}>
                        <div>{emp.lastSeen ? new Date(emp.lastSeen).toLocaleTimeString() : "—"}</div>
                        {leaderMode && (
                          <div style={{marginTop:6}}>
                            {!emp.isLeader ? <button className="btn-outline" onClick={()=>promoteToLeader(emp.userId)}>Make leader</button> : <button className="btn-outline" onClick={()=>demoteLeader(emp.userId)}>Remove leader</button>}
                          </div>
                        )}
                      </div>
                    </div>
                    {emp.lastLocation && <div className="small" style={{marginTop:6}}>Lat {emp.lastLocation.lat.toFixed(4)}, Lon {emp.lastLocation.lon.toFixed(4)}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="small" style={{marginTop:12}}>
        <ul>
          <li>Check-out allowed only after 5:00 PM.</li>
          <li>Location is captured only while checked-in.</li>
          <li>To install: open the app in mobile browser and use "Add to Home Screen".</li>
          <li>Default leader passcode = <strong>leader123</strong>. Change after first login.</li>
        </ul>
      </div>
    </div>
  );
}
