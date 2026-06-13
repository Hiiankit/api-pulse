import React, { useState } from "react";
import { ShieldAlert, Code, Check } from "lucide-react";

type BackendKey = "express" | "flask" | "fastapi" | "springboot" | "extension";

export const CorsHelp: React.FC = () => {
  const [activeTab, setActiveTab] = useState<BackendKey>("express");
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const snippets: Record<BackendKey, { title: string; code: string; lang: string }> = {
    express: {
      title: "Node.js & Express",
      code: `// 1. Install cors package: npm install cors
const express = require('express');
const cors = require('cors');
const app = express();

// 2. Enable CORS for all origins
app.use(cors());

// 3. Or restrict to specific origins (e.g. vercel)
// app.use(cors({ origin: 'https://your-app.vercel.app' }));`,
      lang: "javascript"
    },
    flask: {
      title: "Python Flask",
      code: `# 1. Install flask-cors: pip install flask-cors
from flask import Flask
from flask_cors import CORS

app = Flask(__name__)
# 2. Enable CORS for all routes
CORS(app)`,
      lang: "python"
    },
    fastapi: {
      title: "Python FastAPI",
      code: `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Enable CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)`,
      lang: "python"
    },
    springboot: {
      title: "Java Spring Boot",
      code: `import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.RestController;

@RestController
// Allow CORS requests on this controller
@CrossOrigin(origins = "*", allowedHeaders = "*")
public class ProductController {
    // Endpoints
}`,
      lang: "java"
    },
    extension: {
      title: "Browser Override",
      code: `If you do not have access to the backend source code:

1. Install the Chrome/Firefox extension: "Allow CORS: Access-Control-Allow-Origin"
2. Turn the extension toggle to ON (active).
3. Refresh this page and rerun the local tests.

*Note: Turn this off after testing, as it relaxes browser security rules.`,
      lang: "text"
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(snippets[activeTab].code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="glass-card" style={{ padding: "16px", background: "rgba(239, 68, 68, 0.02)", border: "1px solid rgba(239, 68, 68, 0.15)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <ShieldAlert size={20} style={{ color: "var(--warning)" }} />
          <span style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-primary)" }}>
            CORS Connection Issues?
          </span>
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="btn btn-secondary"
          style={{ padding: "4px 10px", fontSize: "11px" }}
        >
          {isOpen ? "Hide Help" : "Show Setup Details"}
        </button>
      </div>

      <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "8px", marginBottom: 0 }}>
        Since your backend runs on <code>localhost</code>, the browser blocks requests unless CORS headers are explicitly sent by your server.
      </p>

      {isOpen && (
        <div style={{ marginTop: "16px", borderTop: "1px solid var(--border-color)", paddingTop: "14px" }}>
          <div style={{ display: "flex", gap: "4px", overflowX: "auto", paddingBottom: "8px", borderBottom: "1px solid var(--border-color)" }}>
            {(Object.keys(snippets) as BackendKey[]).map((key) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                style={{
                  padding: "4px 8px",
                  fontSize: "11px",
                  background: activeTab === key ? "var(--primary)" : "transparent",
                  color: activeTab === key ? "white" : "var(--text-secondary)",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  whiteSpace: "nowrap"
                }}
              >
                {snippets[key].title}
              </button>
            ))}
          </div>

          <div style={{ marginTop: "12px", position: "relative" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <span style={{ fontSize: "10px", color: "var(--text-muted)", textTransform: "uppercase" }}>
                Config Snippet ({snippets[activeTab].lang})
              </span>
              {activeTab !== "extension" && (
                <button
                  onClick={copyCode}
                  style={{
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "none",
                    color: "var(--text-secondary)",
                    fontSize: "10px",
                    padding: "2px 6px",
                    borderRadius: "3px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px"
                  }}
                >
                  {copied ? <Check size={10} style={{ color: "var(--success)" }} /> : <Code size={10} />}
                  <span>{copied ? "Copied" : "Copy Code"}</span>
                </button>
              )}
            </div>
            <pre style={{
              background: "rgba(0, 0, 0, 0.4)",
              border: "1px solid var(--border-color)",
              padding: "12px",
              borderRadius: "var(--radius-sm)",
              margin: 0,
              fontSize: "11px",
              lineHeight: "1.5",
              color: "var(--accent-cyan)",
              overflowX: "auto",
              fontFamily: "var(--font-mono)",
              whiteSpace: "pre"
            }}>
              {snippets[activeTab].code}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
