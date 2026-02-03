import React from 'react';

export const ChatbotIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg
    viewBox="0 0 200 200"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <g fill="currentColor">
      {/* Shadow */}
      <path opacity="0.3" d="M60 185 a60 10 0 0 0 80 0 a60 10 0 0 1 -80 0 Z" />

      {/* Main wizard shape (using a compound path for cutouts) */}
      <path
        fillRule="evenodd"
        d="M 100 10 C 62.7 51.1 52.3 64.9 40 85 H 160 C 147.7 64.9 137.3 51.1 100 10 Z M 38 85 C 55 95 145 95 162 85 C 145 90 55 90 38 85 Z M 55 98 C -10 130 10 190 70 175 L 130 175 C 190 190 210 130 145 98 H 55 Z M 80 100 a 7,7 0 1,1 0,0.1 Z M 120 100 a 7,7 0 1,1 0,0.1 Z M 95 105 a 15,10 0 0,1 10,0 Z"
      />
      
      {/* Hat decorations */}
      <g transform="translate(15, -5)">
        <path d="M 60,50 A 5 5 0 0 0 55 55 A 3 3 0 0 1 60 50 Z" />
        <path d="M 90,55 l-2.2,0.7 -0.7,2.2 -0.7,-2.2 -2.2,-0.7 2.2,-0.7 0.7,-2.2 0.7,2.2Z" />
        <path d="M 70,70 A 4 4 0 0 0 66 74 A 2 2 0 0 1 70 70 Z" />
      </g>

    </g>
  </svg>
);
