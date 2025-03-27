import React from 'react';
import ProjectCard from './ProjectCard';

interface ProjectSectionProps {
  id: string;
  title: string;
  description: string;
  projects: Array<React.ComponentProps<typeof ProjectCard>>;
}

export default function ProjectSection({ id, title, description, projects }: ProjectSectionProps) {
  return (
    <section id={id} className="py-16">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl font-bold mb-4">{title}</h2>
        <p className="text-gray-600 mb-8 max-w-2xl">{description}</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {projects.map((project, index) => (
            <ProjectCard key={index} {...project} />
          ))}
        </div>
      </div>
    </section>
  );
}