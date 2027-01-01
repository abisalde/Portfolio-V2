import { useState } from 'react';

import type { FeaturedProject } from '@/data/projects';

import { BrandMark } from '../BrandMark';
import { ExternalLink } from '../ExternalLink';

function PreviewImage({
  visual,
  wide,
}: {
  visual: Extract<FeaturedProject['visual'], { kind: 'screenshot' }>;
  wide?: boolean;
}) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>(
    'loading',
  );

  return (
    <div className='relative' aria-busy={status === 'loading'}>
      <img
        src={visual.src}
        alt={visual.alt}
        width={visual.width}
        height={visual.height}
        loading='lazy'
        decoding='async'
        onLoad={async (event) => {
          try {
            await event.currentTarget.decode();
            setStatus('loaded');
          } catch {
            setStatus('failed');
          }
        }}
        onError={() => setStatus('failed')}
        className={[
          wide
            ? 'block h-auto w-full'
            : 'block aspect-4/3 w-full object-contain',
          'transition-opacity duration-300 motion-reduce:transition-none',
          status === 'loaded' ? 'opacity-100' : 'opacity-0',
        ].join(' ')}
      />
      {status === 'loading' && (
        <div
          role='status'
          className='absolute inset-0 flex flex-col items-center justify-center gap-4 bg-paper'
        >
          <div
            aria-hidden='true'
            className='relative flex size-20 items-center justify-center'
          >
            <svg
              viewBox='0 0 80 80'
              className='absolute inset-0 size-20 text-teal motion-safe:animate-[spin_6s_linear_infinite]'
            >
              <circle
                cx='40'
                cy='40'
                r='27'
                fill='none'
                stroke='currentColor'
                strokeWidth='8'
              />
              {Array.from({ length: 12 }, (_, index) => (
                <rect
                  key={index}
                  x='36'
                  y='3'
                  width='8'
                  height='13'
                  rx='2'
                  fill='currentColor'
                  transform={`rotate(${index * 30} 40 40)`}
                />
              ))}
            </svg>
            <BrandMark />
          </div>
          <span className='font-mono text-xs tracking-widest text-muted'>
            abisalde
          </span>
          <span className='sr-only'>Loading preview</span>
        </div>
      )}
      {status === 'failed' && (
        <div
          role='status'
          className='absolute inset-0 flex items-center justify-center bg-paper p-4 text-center text-sm text-muted'
        >
          Preview unavailable. Open website ↗
        </div>
      )}
    </div>
  );
}

export function ProjectVisual({ project }: { project: FeaturedProject }) {
  const { visual } = project;

  if (visual.kind === 'screenshot') {
    return (
      <ExternalLink
        href={visual.href}
        className='block overflow-hidden rounded-sm border border-line bg-surface hover:border-teal'
      >
        <div
          aria-hidden='true'
          className='flex items-center justify-between border-b border-line px-4 py-2.5 font-mono text-[11px] text-muted'
        >
          <span className='tracking-[3px]'>●●●</span>
          <span>{new URL(visual.href).hostname}</span>
          <span>↗</span>
        </div>
        <PreviewImage key={visual.src} visual={visual} wide={project.wide} />
      </ExternalLink>
    );
  }

  return (
    <figure className='overflow-hidden rounded-sm border border-line bg-surface font-mono text-sm'>
      <div className='flex border-b border-line text-xs'>
        <span className='border-b-2 border-inspect px-4 py-2.5'>Layers</span>
        <span className='px-4 py-2.5 text-muted'>{project.title}</span>
      </div>
      <ol className='p-3'>
        {visual.layers.map((layer) => (
          <li
            key={layer.name}
            className='flex flex-wrap items-baseline gap-x-3 rounded-sm px-3 py-3 first:bg-inspect-soft'
          >
            <span aria-hidden='true' className='text-inspect'>
              ▸
            </span>
            <span className='font-medium'>{layer.name}</span>
            <span className='text-muted'>{layer.detail}</span>
          </li>
        ))}
      </ol>
      <figcaption className='sr-only'>
        How {project.title} is put together
      </figcaption>
    </figure>
  );
}
