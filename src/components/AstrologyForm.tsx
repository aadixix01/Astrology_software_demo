import React, { useState } from "react";

type AstrologyFormProps = {
  port: number | string | null;
};

type FormState = {
  name: string;
  date: string;
  latitude: string;
  longitude: string;
  timezone: string;
  ayanamsa: "lahiri" | "raman" | "kp";
};

const AstrologyForm: React.FC<AstrologyFormProps> = ({ port }) => {
  const [form, setForm] = useState<FormState>({
    name: "Rahul Sharma",
    date: "2006-03-23",
    latitude: "28.628646",
    longitude: "77.226826",
    timezone: "Asia/Kolkata",
    ayanamsa: "lahiri",
  });

  const [loading, setLoading] = useState<boolean>(false);
  const [response, setResponse] = useState<any>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!port) {
      console.error("Backend port not available");
      return;
    }

    try {
      setLoading(true);

      const res = await fetch(
        `http://localhost:${port}/api/kundli/genrate-kundli`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        },
      );
      console.log("res", res);

      const data = await res.json();
      setResponse(data);
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-950 via-purple-950 to-black text-white flex items-center justify-center p-6">
      <div className="w-full max-w-xl bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-2xl">
        <h1 className="text-2xl font-semibold text-center mb-6">
          🕉️ Vedic Astrology Kundli Generator
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            className="w-full p-3 rounded-lg bg-black/30 border border-white/20"
          />

          <input
            name="date"
            type="date"
            value={form.date}
            onChange={handleChange}
            className="w-full p-3 rounded-lg bg-black/30 border border-white/20"
          />

          <input
            name="latitude"
            value={form.latitude}
            onChange={handleChange}
            className="w-full p-3 rounded-lg bg-black/30 border border-white/20"
          />

          <input
            name="longitude"
            value={form.longitude}
            onChange={handleChange}
            className="w-full p-3 rounded-lg bg-black/30 border border-white/20"
          />

          <input
            name="timezone"
            value={form.timezone}
            onChange={handleChange}
            className="w-full p-3 rounded-lg bg-black/30 border border-white/20"
          />

          <select
            name="ayanamsa"
            value={form.ayanamsa}
            onChange={handleChange}
            className="w-full p-3 rounded-lg bg-black/30 border border-white/20"
          >
            <option value="lahiri">Lahiri</option>
            <option value="raman">Raman</option>
            <option value="kp">KP</option>
          </select>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-gradient-to-r from-orange-500 to-pink-600 font-semibold hover:scale-[1.02] transition"
          >
            {loading ? "Calculating Karma..." : "Generate Kundli 🔱"}
          </button>
        </form>

        {response && (
          <div className="mt-6 p-4 bg-black/40 rounded-lg border border-white/10">
            <pre className="text-xs overflow-auto">
              {JSON.stringify(response, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};

export default AstrologyForm;
