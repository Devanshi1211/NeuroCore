from typing import Any
import numpy as np
import pandas as pd

try:
    import torch
    import torch.nn as nn
    HAS_TORCH = True
except ImportError:
    HAS_TORCH = False


class NumpyANN:
    """
    Lightweight, extensible 2-layer Feedforward Neural Network (MLP) in NumPy
    used when PyTorch is unavailable on the host Python runtime.
    """

    def __init__(self, input_dim: int, hidden_dim: int = 8, lr: float = 0.02, seed: int = 42):
        rng = np.random.default_rng(seed)
        self.W1 = rng.normal(0.0, 0.2, size=(input_dim, hidden_dim))
        self.b1 = np.zeros((1, hidden_dim))
        self.W2 = rng.normal(0.0, 0.2, size=(hidden_dim, 1))
        self.b2 = np.zeros((1, 1))
        self.lr = lr

    @staticmethod
    def _relu(x: np.ndarray) -> np.ndarray:
        return np.maximum(0.0, x)

    def forward(self, X: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        z1 = X @ self.W1 + self.b1
        a1 = self._relu(z1)
        out = a1 @ self.W2 + self.b2
        return z1, a1, out

    def fit_and_evaluate(
        self, X_train: np.ndarray, y_train: np.ndarray, X_val: np.ndarray, y_val: np.ndarray, epochs: int = 120
    ) -> dict[str, float]:
        n = max(len(X_train), 1)
        for _ in range(epochs):
            z1, a1, pred = self.forward(X_train)
            err = pred - y_train
            dW2 = (a1.T @ err) / n
            db2 = np.mean(err, axis=0, keepdims=True)
            da1 = err @ self.W2.T
            dz1 = da1 * (z1 > 0)
            dW1 = (X_train.T @ dz1) / n
            db1 = np.mean(dz1, axis=0, keepdims=True)

            self.W2 -= self.lr * np.clip(dW2, -1.0, 1.0)
            self.b2 -= self.lr * np.clip(db2, -1.0, 1.0)
            self.W1 -= self.lr * np.clip(dW1, -1.0, 1.0)
            self.b1 -= self.lr * np.clip(db1, -1.0, 1.0)

        _, _, train_pred = self.forward(X_train)
        _, _, val_pred = self.forward(X_val)
        train_mse = float(np.mean((train_pred - y_train) ** 2))
        val_mse = float(np.mean((val_pred - y_val) ** 2))
        val_mae = float(np.mean(np.abs(val_pred - y_val)))
        return {
            "train_mse": round(train_mse, 4),
            "val_mse": round(val_mse, 4),
            "val_mae": round(val_mae, 4),
        }

    def predict(self, X: np.ndarray) -> np.ndarray:
        _, _, out = self.forward(X)
        return out


def run_deep_learning_analysis(df: pd.DataFrame) -> dict[str, Any]:
    """
    Extensible Deep Learning evaluation on real sequential user sessions.
    - Uses PyTorch if installed; otherwise falls back to NumPy ANN.
    - Requires >= 5 sequential sessions to perform train/validation split & sequence forecasting.
    """
    n_sessions = len(df)
    backend_engine = "PyTorch" if HAS_TORCH else "NumPy-ANN (PyTorch-compatible interface)"

    if n_sessions < 5:
        return {
            "status": "insufficient_data",
            "engine": backend_engine,
            "is_experimental": True,
            "sessions_available": n_sessions,
            "minimum_required": 5,
            "message": (
                f"Deep learning sequence validation requires at least 5 real sessions "
                f"(currently {n_sessions}). Play {5 - n_sessions} more session(s) to run ANN evaluation."
            ),
            "evaluation": None,
        }

    # Structured tabular ANN predicting next-session composite index from current session features
    feature_cols = ["accuracy", "avg_rt_ms", "consistency_score", "difficulty_num"]
    X_raw = df[feature_cols].fillna(0.0).to_numpy(dtype=float)
    y_raw = df["composite_index"].to_numpy(dtype=float).reshape(-1, 1)

    # Shift for next-session sequential prediction: X[t] -> y[t+1]
    X_seq = X_raw[:-1]
    y_seq = y_raw[1:]

    mean = X_seq.mean(axis=0, keepdims=True)
    std = np.where(X_seq.std(axis=0, keepdims=True) < 1e-6, 1.0, X_seq.std(axis=0, keepdims=True))
    X_norm = (X_seq - mean) / std
    y_norm = y_seq / 100.0

    split_idx = max(1, int(len(X_norm) * 0.75))
    if split_idx >= len(X_norm):
        split_idx = len(X_norm) - 1

    X_train, X_val = X_norm[:split_idx], X_norm[split_idx:]
    y_train, y_val = y_norm[:split_idx], y_norm[split_idx:]

    if HAS_TORCH:
        torch.manual_seed(42)
        model = nn.Sequential(nn.Linear(X_train.shape[1], 8), nn.ReLU(), nn.Linear(8, 1))
        opt = torch.optim.Adam(model.parameters(), lr=0.02)
        loss_fn = nn.MSELoss()
        xt = torch.tensor(X_train, dtype=torch.float32)
        yt = torch.tensor(y_train, dtype=torch.float32)
        xv = torch.tensor(X_val, dtype=torch.float32)
        yv = torch.tensor(y_val, dtype=torch.float32)
        for _ in range(120):
            opt.zero_grad()
            loss = loss_fn(model(xt), yt)
            loss.backward()
            opt.step()
        with torch.no_grad():
            train_mse = float(loss_fn(model(xt), yt).item())
            val_pred_t = model(xv)
            val_mse = float(loss_fn(val_pred_t, yv).item())
            val_mae = float(torch.mean(torch.abs(val_pred_t - yv)).item())
            latest_norm = (X_raw[-1:] - mean) / std
            next_pred = float(model(torch.tensor(latest_norm, dtype=torch.float32)).item() * 100.0)
        metrics = {
            "train_mse": round(train_mse, 4),
            "val_mse": round(val_mse, 4),
            "val_mae": round(val_mae, 4),
        }
    else:
        ann = NumpyANN(input_dim=X_train.shape[1], hidden_dim=8, lr=0.03)
        metrics = ann.fit_and_evaluate(X_train, y_train, X_val, y_val, epochs=120)
        latest_norm = (X_raw[-1:] - mean) / std
        next_pred = float(ann.predict(latest_norm)[0, 0] * 100.0)

    next_pred = round(float(np.clip(next_pred, 0.0, 100.0)), 1)

    return {
        "status": "evaluated",
        "engine": backend_engine,
        "architecture": "2-Layer Sequential ANN (8 hidden ReLU units)",
        "is_experimental": True,
        "sessions_available": n_sessions,
        "train_samples": int(len(X_train)),
        "val_samples": int(len(X_val)),
        "evaluation": {
            "train_mse": metrics["train_mse"],
            "val_mse": metrics["val_mse"],
            "val_mae_points": round(metrics["val_mae"] * 100.0, 2),
        },
        "experimental_next_session_composite_forecast": next_pred,
        "disclaimer": (
            "Experimental deep learning forecast validated on your sequential sessions. "
            "Not a clinical prediction or IQ estimate."
        ),
    }
