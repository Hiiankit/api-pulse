import React, { useEffect, useRef, useState } from "react";
import { Terminal, Trash2, Copy, Check } from "lucide-react";

export type LogLevel = "info" | "success" | "warn" | "error" | "debug" | "network";

export interface LogEntry {
  timestamp: Date;
  level: LogLevel;
  message: string;
  details?: any;
}

interface TerminalLogProps {
  logs: LogEntry[];
  onClear: () => void;
}

export const TerminalLog: React.FC<TerminalLogProps> = ({ logs, onClear }) => {
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [expandedDetails, setExpandedDetails] = useState<Record<number, boolean>>({});

  // Auto-scroll to bottom
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const handleCopy = () => {
    const text = logs
      .map((l) => `[${l.timestamp.toLocaleTimeString()}] [${l.level.toUpperCase()}] ${l.message} ${l.details ? `\nPayload: ${JSON.stringify(l.details, null, 2)}` : ""}`)
      .join("\n");
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleDetails = (idx: number) => {
    setExpandedDetails((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const getLogColor = (level: LogLevel) => {
    switch (level) {
      case "success": return "var(--success)";
      case "warn": return "var(--warning)";
      case "error": return "var(--danger)";
      case "network": return "var(--accent-cyan)";
      case "debug": return "var(--text-muted)";
      default: return "var(--text-primary)";
    }
  };

  return (
    <div
      className="glass-card terminal-container"
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        minHeight: "240px",
        background: "rgba(3, 4, 7, 0.9)",
        border: "1px solid rgba(255, 255, 255, 0.05)",
        overflow: "hidden",
        position: "relative"
      }}
    >
      {/* Terminal Header */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "10px 16px",
        background: "rgba(255, 255, 255, 0.02)",
        borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
        zIndex: 3
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Terminal size={14} style={{ color: "var(--accent-cyan)" }} />
          <span style={{ fontFamily: "var(--font-mono)", fontSize: "11px", fontWeight: "bold", color: "var(--text-secondary)" }}>
            TERMINAL_CONSOLE
          </span>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            onClick={handleCopy}
            className="btn"
            style={{
              padding: "4px 8px",
              fontSize: "11px",
              background: "transparent",
              borderColor: "rgba(255, 255, 255, 0.05)"
            }}
            title="Copy Logs"
          >
            {copied ? <Check size={12} style={{ color: "var(--success)" }} /> : <Copy size={12} />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          <button
            onClick={onClear}
            className="btn"
            style={{
              padding: "4px 8px",
              fontSize: "11px",
              background: "transparent",
              borderColor: "rgba(255, 255, 255, 0.05)"
            }}
            title="Clear Console"
          >
            <Trash2 size={12} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Terminal Scroll Window */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "16px",
          fontFamily: "var(--font-mono)",
          fontSize: "12px",
          lineHeight: "1.6",
          zIndex: 3
        }}
      >
        {logs.length === 0 ? (
          <div style={{ color: "var(--text-muted)", display: "flex", alignItems: "center", justifyContent: "center", height: "100%" }}>
            Console idle. Run a test to begin validation output...
          </div>
        ) : (
          logs.map((log, idx) => (
            <div key={idx} style={{ marginBottom: "8px" }}>
              <span style={{ color: "var(--text-muted)" }}>
                [{log.timestamp.toLocaleTimeString()}]
              </span>{" "}
              <span style={{ color: getLogColor(log.level), fontWeight: "bold" }}>
                [{log.level.toUpperCase()}]
              </span>{" "}
              <span style={{ color: log.level === "debug" ? "var(--text-muted)" : "var(--text-primary)" }}>
                {log.message}
              </span>
              {log.details && (
                <div style={{ marginTop: "4px", marginLeft: "20px" }}>
                  <button
                    onClick={() => toggleDetails(idx)}
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.05)",
                      color: "var(--text-secondary)",
                      fontSize: "10px",
                      padding: "2px 6px",
                      borderRadius: "3px",
                      cursor: "pointer",
                      fontFamily: "var(--font-mono)"
                    }}
                  >
                    {expandedDetails[idx] ? "Hide Data" : "Inspect Data"}
                  </button>
                  {expandedDetails[idx] && (
                    <pre style={{
                      marginTop: "6px",
                      padding: "8px 12px",
                      background: "rgba(0, 0, 0, 0.4)",
                      border: "1px solid rgba(255, 255, 255, 0.05)",
                      borderRadius: "4px",
                      overflowX: "auto",
                      color: "var(--accent-cyan)",
                      fontSize: "11px",
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-all"
                    }}>
                      {typeof log.details === "string" ? log.details : JSON.stringify(log.details, null, 2)}
                    </pre>
                  )}
                </div>
              )}
            </div>
          ))
        )}
        <div ref={terminalEndRef} />
      </div>
    </div>
  );
};
