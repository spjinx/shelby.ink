import React from 'react';
import { ExternalLink, Github } from 'lucide-react';

interface Tool {
  name: string;
  color: string;
}

interface ProjectCardProps {
  title: string;
  description: string;
  imageUrl: string;
  tools: Tool[];
  demoUrl?: string;
  githubUrl?: string;
  process?: string[];
}

export default function ProjectCard({
  title,
  description,
  imageUrl,
  tools,
  demoUrl,
  githubUrl,
  process,
}: ProjectCardProps) {
  const [showProcess, setShowProcess] = React.useState(false);

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden transition-transform hover:scale-[1.02]">
      <div className="relative aspect-video overflow-hidden">
        <img
          src={imageUrl}
          alt={title}
          className="object-cover w-full h-full"
          loading="lazy"
        />
      </div>
      
      <div className="p-6">
        <h3 className="text-xl font-semibold mb-2">{title}</h3>
        <p className="text-gray-600 mb-4">{description}</p>

        <div className="flex flex-wrap gap-2 mb-4">
          {tools.map((tool) => (
            <span
              key={tool.name}
              className={`px-3 py-1 rounded-full text-sm ${tool.color}`}
            >
              {tool.name}
            </span>
          ))}
        </div>

        {process && (
          <div className="mb-4">
            <button
              onClick={() => setShowProcess(!showProcess)}
              className="text-purple-600 hover:text-purple-700 font-medium"
            >
              {showProcess ? 'Hide Process' : 'Show Process'}
            </button>
            
            {showProcess && (
              <ol className="mt-2 space-y-2 list-decimal list-inside text-gray-600">
                {process.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            )}
          </div>
        )}

        <div className="flex space-x-4">
          {demoUrl && (
            <a
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 text-blue-600 hover:text-blue-700"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Live Demo</span>
            </a>
          )}
          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 text-gray-700 hover:text-gray-900"
            >
              <Github className="w-4 h-4" />
              <span>Source Code</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}