import React, { useState, useEffect } from "react";
import { Play, Eye, EyeOff, Settings, AlertCircle, CheckCircle } from "lucide-react";

export interface ConfigData {
  baseUrl: string;
  apiKey: string;
  useLocalMock: boolean;
  healthPath: string;
  productsPath: string;
  dtoSchema: string;
}

interface ConfigPanelProps {
  onStartValidation: (config: ConfigData) => void;
  isRunning: boolean;
}

const DEFAULT_DTO = `{
  "name": "Premium Wireless Headphones",
  "price": 129.99,
  "description": "Active noise cancelling, 40h battery life, spatial audio support.",
  "category": "Electronics",
  "stock": 45
}`;

export const ConfigPanel: React.FC<ConfigPanelProps> = ({ onStartValidation, isRunning }) => {
  const [port, setPort] = useState<string>("3000");
  const [host, setHost] = useState<string>("http://localhost");
  const [apiKey, setApiKey] = useState<string>("");
  const [useLocalMock, setUseLocalMock] = useState<boolean>(false);
  const [showKey, setShowKey] = useState<boolean>(false);
  const [healthPath, setHealthPath] = useState<string>("/health");
  const [productsPath, setProductsPath] = useState<string>("/api/v1/products");
  const [dtoSchema, setDtoSchema] = useState<string>(DEFAULT_DTO);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [jsonError, setJsonError] = useState<string | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    const savedKey = localStorage.getItem("validator_gemini_api_key");
    if (savedKey) setApiKey(savedKey);

    const savedPort = localStorage.getItem("validator_backend_port");
    if (savedPort) setPort(savedPort);

    const savedHost = localStorage.getItem("validator_backend_host");
    if (savedHost) setHost(savedHost || "http://localhost");

    const savedDto = localStorage.getItem("validator_product_dto");
    if (savedDto) setDtoSchema(savedDto);

    const savedHealth = localStorage.getItem("validator_health_path");
    if (savedHealth) setHealthPath(savedHealth);

    const savedProducts = localStorage.getItem("validator_products_path");
    if (savedProducts) setProductsPath(savedProducts);

    const savedLocalMock = localStorage.getItem("validator_use_local_mock") === "true";
    setUseLocalMock(savedLocalMock);
  }, []);

  // Validate JSON schema
  useEffect(() => {
    if (!dtoSchema.trim()) {
      setJsonError("Product DTO cannot be empty");
      return;
    }
    try {
      JSON.parse(dtoSchema);
      setJsonError(null);
    } catch (err: any) {
      setJsonError(err.message);
    }
  }, [dtoSchema]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (jsonError) return;

    // Save to localStorage
    localStorage.setItem("validator_gemini_api_key", apiKey);
    localStorage.setItem("validator_backend_port", port);
    localStorage.setItem("validator_backend_host", host);
    localStorage.setItem("validator_product_dto", dtoSchema);
    localStorage.setItem("validator_health_path", healthPath);
    localStorage.setItem("validator_products_path", productsPath);
    localStorage.setItem("validator_use_local_mock", String(useLocalMock));

    const baseUrl = port.trim() ? `${host.trim()}:${port.trim()}` : host.trim();

    onStartValidation({
      baseUrl,
      apiKey: useLocalMock ? "" : apiKey,
      useLocalMock,
      healthPath,
      productsPath,
      dtoSchema,
    });
  };

  return (
    <div className="glass-card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px", borderBottom: "1px solid var(--border-color)", paddingBottom: "14px" }}>
        <Settings size={20} className="spinner" style={{ color: "var(--primary)", animationDuration: isRunning ? "4s" : "0s" }} />
        <h2 style={{ margin: 0, fontSize: "18px" }}>Configuration</h2>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Localhost Host & Port */}
        <div style={{ display: "flex", gap: "10px" }}>
          <div style={{ flex: 2 }}>
            <label htmlFor="host">Host</label>
            <input
              id="host"
              type="text"
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="http://localhost"
              disabled={isRunning}
              required
              style={{ width: "100%" }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label htmlFor="port">Port</label>
            <input
              id="port"
              type="text"
              value={port}
              onChange={(e) => setPort(e.target.value)}
              placeholder="3000"
              disabled={isRunning}
              style={{ width: "100%" }}
            />
          </div>
        </div>

        {/* Local Mock Checkbox */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "4px 0" }}>
          <input
            id="use-local-mock"
            type="checkbox"
            checked={useLocalMock}
            onChange={(e) => setUseLocalMock(e.target.checked)}
            disabled={isRunning}
            style={{ width: "auto", cursor: "pointer" }}
          />
          <label htmlFor="use-local-mock" style={{ margin: 0, cursor: "pointer", textTransform: "none", fontSize: "13px", color: "var(--text-primary)" }}>
            Bypass AI & use client mock generator
          </label>
        </div>

        {/* Gemini API Key */}
        {!useLocalMock && (
          <div style={{ position: "relative" }}>
            <label htmlFor="api-key">Gemini API Key</label>
            <div style={{ display: "flex", position: "relative" }}>
              <input
                id="api-key"
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy..."
                disabled={isRunning}
                required={!useLocalMock}
                style={{ width: "100%", paddingRight: "40px" }}
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                style={{
                  position: "absolute",
                  right: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  color: "var(--text-secondary)",
                  cursor: "pointer",
                  padding: "4px"
                }}
              >
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>
              Your key is stored strictly locally in your browser.
            </p>
          </div>
        )}

        {/* Product DTO Schema */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <label style={{ marginBottom: 0 }}>Product DTO Template (JSON)</label>
            {jsonError ? (
              <span className="badge badge-danger" style={{ display: "inline-flex", alignItems: "center", gap: "4px", textTransform: "none" }}>
                <AlertCircle size={10} /> Invalid JSON
              </span>
            ) : (
              <span className="badge badge-success" style={{ display: "inline-flex", alignItems: "center", gap: "4px", textTransform: "none" }}>
                <CheckCircle size={10} /> Valid JSON
              </span>
            )}
          </div>
          <textarea
            value={dtoSchema}
            onChange={(e) => setDtoSchema(e.target.value)}
            disabled={isRunning}
            rows={6}
            style={{
              width: "100%",
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              background: "rgba(0, 0, 0, 0.2)",
              borderColor: jsonError ? "var(--danger)" : "var(--border-color)",
              resize: "vertical"
            }}
          />
          {jsonError && (
            <p style={{ fontSize: "11px", color: "var(--danger)", marginTop: "4px", fontFamily: "var(--font-mono)" }}>
              {jsonError}
            </p>
          )}
        </div>

        {/* Advanced Config Toggle */}
        <div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowAdvanced(!showAdvanced)}
            style={{
              padding: "6px 12px",
              fontSize: "12px",
              width: "100%",
              justifyContent: "space-between"
            }}
          >
            <span>Advanced API Endpoints</span>
            <span>{showAdvanced ? "▲" : "▼"}</span>
          </button>

          {showAdvanced && (
            <div style={{
              marginTop: "12px",
              padding: "12px",
              background: "rgba(255, 255, 255, 0.02)",
              border: "1px dashed var(--border-color)",
              borderRadius: "var(--radius-sm)",
              display: "flex",
              flexDirection: "column",
              gap: "12px"
            }}>
              <div>
                <label htmlFor="health-path">Health Check Endpoint</label>
                <input
                  id="health-path"
                  type="text"
                  value={healthPath}
                  onChange={(e) => setHealthPath(e.target.value)}
                  placeholder="/health"
                  disabled={isRunning}
                  style={{ width: "100%" }}
                />
              </div>
              <div>
                <label htmlFor="products-path">Products API Endpoint</label>
                <input
                  id="products-path"
                  type="text"
                  value={productsPath}
                  onChange={(e) => setProductsPath(e.target.value)}
                  placeholder="/api/v1/products"
                  disabled={isRunning}
                  style={{ width: "100%" }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Start Button */}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isRunning || !!jsonError || (!useLocalMock && !apiKey.trim())}
          style={{ width: "100%", height: "46px", marginTop: "8px" }}
        >
          <Play size={18} fill="currentColor" />
          <span>{isRunning ? "Running Validation..." : "Start Localhost Test"}</span>
        </button>
      </form>
    </div>
  );
};
