import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { LandingPage } from "./pages/LandingPage";
import { Dashboard } from "./pages/Dashboard";
import { AIRenderer } from "./pages/AIRenderer";
import { SketchStudio } from "./pages/SketchStudio";
import { DesignGallery } from "./pages/DesignGallery";
import { MyProjects } from "./pages/MyProjects";
import { Settings } from "./pages/Settings";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/renderer" element={<AIRenderer />} />
        <Route path="/sketch-studio" element={<SketchStudio />} />
        <Route path="/gallery" element={<DesignGallery />} />
        <Route path="/projects" element={<MyProjects />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
