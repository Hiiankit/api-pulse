import React, { useState } from "react";
import { CheckCircle2, XCircle, AlertCircle, ChevronDown, ChevronUp, Layers, Terminal } from "lucide-react";

export interface TestStepDetails {
  method: string;
  url: string;
  requestBody?: any;
  responseStatus?: number;
  responseBody?: any;
  error?: string;
  assertions?: { name: string; passed: boolean }[];
}

export interface TestStep {
  id: string;
  name: string;
  description: string;
  status: "idle" | "pending" | "success" | "error";
  details?: TestStepDetails;
}

interface TestRunnerProps {
  steps: TestStep[];
  isRunning: boolean;
}

export const TestRunner: React.FC<TestRunnerProps> = ({ steps, isRunning }) => {
  const [expandedStep, setExpandedStep] = useState<string | null>(null);

  const getStatusIcon = (status: TestStep["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle2 size={20} style={{ color: "var(--success)" }} />;
      case "error":
        return <XCircle size={20} style={{ color: "var(--danger)" }} />;
      case "pending":
        return (
          <div className="spinner" style={{
            width: "18px",
            height: "18px",
            border: "2px solid rgba(139, 92, 246, 0.2)",
            borderTopColor: "var(--primary)",
            borderRadius: "50%"
          }} />
        );
      default:
        return <AlertCircle size={20} style={{ color: "var(--text-muted)" }} />;
    }
  };

  const getStepBorderColor = (status: TestStep["status"]) => {
    switch (status) {
      case "success": return "rgba(16, 185, 129, 0.2)";
      case "error": return "rgba(239, 68, 68, 0.3)";
      case "pending": return "rgba(139, 92, 246, 0.4)";
      default: return "var(--border-color)";
    }
  };

  const toggleExpand = (stepId: string) => {
    setExpandedStep((prev) => (prev === stepId ? null : stepId));
  };

  const completedSteps = steps.filter((s) => s.status === "success").length;
  const failedSteps = steps.filter((s) => s.status === "error").length;
  const totalSteps = steps.length;
  const progressPercent = totalSteps > 0 ? Math.round((steps.filter((s) => s.status !== "idle" && s.status !== "pending").length / totalSteps) * 100) : 0;

  // Generate Curl equivalent for the step
  const generateCurl = (details: TestStepDetails) => {
    let curl = `curl -X ${details.method} "${details.url}"`;
    if (details.requestBody) {
      curl += ` \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(details.requestBody)}'`;
    }
    return curl;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Run Summary Dashboard */}
      <div className="glass-card" style={{ padding: "20px", display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{
            background: "rgba(139, 92, 246, 0.1)",
            padding: "10px",
            borderRadius: "50%",
            color: "var(--primary)"
          }}>
            <Layers size={22} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: "16px" }}>Validation Timeline</h3>
            <p style={{ margin: 0, fontSize: "12px", color: "var(--text-secondary)" }}>
              {isRunning ? "Running Localhost test suites..." : "Configure & start testing local server."}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <div style={{ textAlign: "right" }}>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase" }}>Completed</span>
            <div style={{ fontSize: "18px", fontWeight: "bold", color: "var(--success)" }}>{completedSteps} / {totalSteps}</div>
          </div>
          <div style={{ height: "24px", width: "1px", background: "var(--border-color)" }}></div>
          <div style={{ textAlign: "right" }}>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase" }}>Failed</span>
            <div style={{ fontSize: "18px", fontWeight: "bold", color: failedSteps > 0 ? "var(--danger)" : "var(--text-secondary)" }}>{failedSteps}</div>
          </div>
          <div style={{ height: "24px", width: "1px", background: "var(--border-color)" }}></div>
          <div style={{ position: "relative", width: "45px", height: "45px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg style={{ transform: "rotate(-90deg)", width: "45px", height: "45px" }}>
              <circle cx="22.5" cy="22.5" r="18" fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="3" />
              <circle cx="22.5" cy="22.5" r="18" fill="transparent" stroke="var(--primary)" strokeWidth="3"
                strokeDasharray={`${2 * Math.PI * 18}`}
                strokeDashoffset={`${2 * Math.PI * 18 * (1 - progressPercent / 100)}`}
                style={{ transition: "stroke-dashoffset 0.5s ease" }}
              />
            </svg>
            <span style={{ position: "absolute", fontSize: "10px", fontWeight: "bold", color: "var(--text-primary)" }}>
              {progressPercent}%
            </span>
          </div>
        </div>
      </div>

      {/* Step Checklist Timeline */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {steps.map((step) => {
          const isExpanded = expandedStep === step.id;
          const borderStyle = getStepBorderColor(step.status);

          return (
            <div
              key={step.id}
              className="glass-card"
              style={{
                border: `1px solid ${borderStyle}`,
                boxShadow: step.status === "pending" ? "0 0 15px rgba(139, 92, 246, 0.1)" : "none",
                borderRadius: "var(--radius-md)",
                overflow: "hidden"
              }}
            >
              {/* Header block (always visible) */}
              <div
                onClick={() => toggleExpand(step.id)}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "16px 20px",
                  cursor: "pointer",
                  userSelect: "none"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                  {getStatusIcon(step.status)}
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span style={{ fontWeight: "600", fontSize: "14px" }}>{step.name}</span>
                      {step.details?.method && (
                        <span className="badge badge-info" style={{ fontSize: "9px" }}>
                          {step.details.method}
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                      {step.description}
                    </span>
                  </div>
                </div>
                <div>
                  {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
              </div>

              {/* Collapsible details inspector */}
              {isExpanded && (
                <div style={{
                  padding: "0 20px 20px 20px",
                  borderTop: "1px dashed var(--border-color)",
                  background: "rgba(255,255,255,0.01)"
                }}>
                  {step.details ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginTop: "16px" }}>
                      {/* URL Block */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "bold" }}>REQUEST TARGET URL</span>
                        <code style={{ alignSelf: "flex-start", wordBreak: "break-all" }}>{step.details.url}</code>
                      </div>

                      {/* Request Body (if any) */}
                      {step.details.requestBody && (
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "bold" }}>REQUEST BODY PAYLOAD</span>
                          <pre style={{
                            margin: 0,
                            padding: "8px 12px",
                            background: "var(--bg-app)",
                            border: "1px solid var(--border-color)",
                            borderRadius: "4px",
                            color: "var(--text-primary)",
                            fontSize: "11px",
                            fontFamily: "var(--font-mono)",
                            overflowX: "auto"
                          }}>
                            {JSON.stringify(step.details.requestBody, null, 2)}
                          </pre>
                        </div>
                      )}

                      {/* Response Status */}
                      {step.details.responseStatus !== undefined && (
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "bold" }}>RESPONSE STATUS</span>
                          <div>
                            <span className={`badge ${step.details.responseStatus >= 200 && step.details.responseStatus < 300 ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: "12px", textTransform: "none" }}>
                              HTTP {step.details.responseStatus}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Response Body (if any) */}
                      {step.details.responseBody && (
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "bold" }}>RESPONSE PAYLOAD</span>
                          <pre style={{
                            margin: 0,
                            padding: "8px 12px",
                            background: "var(--bg-app)",
                            border: "1px solid var(--border-color)",
                            borderRadius: "4px",
                            color: "var(--accent-cyan)",
                            fontSize: "11px",
                            fontFamily: "var(--font-mono)",
                            overflowX: "auto"
                          }}>
                            {JSON.stringify(step.details.responseBody, null, 2)}
                          </pre>
                        </div>
                      )}

                      {/* Error details (if any) */}
                      {step.details.error && (
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <span style={{ fontSize: "11px", color: "var(--danger)", fontWeight: "bold" }}>ERROR DETAILS</span>
                          <div style={{
                            padding: "10px 14px",
                            background: "rgba(239, 68, 68, 0.05)",
                            border: "1px solid rgba(239, 68, 68, 0.2)",
                            borderRadius: "4px",
                            color: "var(--danger)",
                            fontSize: "12px",
                            fontFamily: "var(--font-mono)"
                          }}>
                            {step.details.error}
                          </div>
                        </div>
                      )}

                      {/* Assertions */}
                      {step.details.assertions && step.details.assertions.length > 0 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "bold" }}>VALIDATION VERIFICATIONS</span>
                          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                            {step.details.assertions.map((ast, i) => (
                              <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px" }}>
                                {ast.passed ? (
                                  <span style={{ color: "var(--success)" }}>✔</span>
                                ) : (
                                  <span style={{ color: "var(--danger)" }}>✘</span>
                                )}
                                <span style={{ color: ast.passed ? "var(--text-primary)" : "var(--text-secondary)" }}>
                                  {ast.name}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Curl Command Tab */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "bold", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          <Terminal size={10} /> LOCAL CURL EMULATOR
                        </span>
                        <pre style={{
                          margin: 0,
                          padding: "8px 12px",
                          background: "rgba(0, 0, 0, 0.3)",
                          border: "1px solid var(--border-color)",
                          borderRadius: "4px",
                          color: "var(--text-secondary)",
                          fontSize: "11px",
                          fontFamily: "var(--font-mono)",
                          overflowX: "auto",
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-all"
                        }}>
                          {generateCurl(step.details)}
                        </pre>
                      </div>
                    </div>
                  ) : (
                    <div style={{ padding: "16px 0", color: "var(--text-muted)", fontSize: "12px", textAlign: "center" }}>
                      This step has not executed yet. No transaction logs available.
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
