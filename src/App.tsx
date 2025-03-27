import React from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import ProjectSection from './components/ProjectSection';

const environmentProjects = [
  {
    title: "Cyberpunk City Scene",
    description: "A detailed 3D environment showcasing a futuristic cityscape with dynamic lighting and atmospheric effects.",
    imageUrl: "https://images.unsplash.com/photo-1515705576963-95cad62945b6?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80",
    tools: [
      { name: "Blender", color: "bg-orange-100 text-orange-800" },
      { name: "Substance Painter", color: "bg-red-100 text-red-800" },
      { name: "Unreal Engine", color: "bg-blue-100 text-blue-800" }
    ],
    process: [
      "Initial concept sketching and reference gathering",
      "Base modeling and architecture layout",
      "Texture creation and material setup",
      "Lighting design and atmosphere",
      "Post-processing and final renders"
    ]
  },
  // Add more projects as needed
];

const softwareProjects = [
  {
    title: "Real-time Collaboration Platform",
    description: "A web-based platform enabling real-time collaboration for 3D artists and developers.",
    imageUrl: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80",
    tools: [
      { name: "React", color: "bg-blue-100 text-blue-800" },
      { name: "TypeScript", color: "bg-indigo-100 text-indigo-800" },
      { name: "WebGL", color: "bg-green-100 text-green-800" }
    ],
    demoUrl: "https://demo.example.com",
    githubUrl: "https://github.com/example/project",
    process: [
      "Architecture planning and tech stack selection",
      "Core functionality implementation",
      "Real-time sync integration",
      "Performance optimization",
      "Testing and deployment"
    ]
  },
  // Add more projects as needed
];

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <Hero />
      
      <ProjectSection
        id="environments"
        title="3D Environments"
        description="Immersive digital environments crafted with attention to detail and atmosphere."
        projects={environmentProjects}
      />
      
      <ProjectSection
        id="software"
        title="Software Engineering"
        description="Innovative software solutions built with modern technologies and best practices."
        projects={softwareProjects}
      />
      
      {/* Add more sections for 3D Modeling, Unity Projects, and Blender Work */}
    </div>
  );
}

export default App;