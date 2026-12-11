import { templateDesign, templateText, type TemplateAudience } from '@/lib/api/template-design';
import { templatePhotos } from '@/lib/api/site-photos';
import { cn } from '@/lib/utils';
import { designVars, TemplateFeatures, TemplateHero } from './template-sections';

const HEIGHT = 800;

/**
 * A picture of the home page a template produces, drawn at the given screen width
 * and scaled to fit its container.
 */
export function TemplateThumbnail({
  content,
  name,
  audience,
  width = 1200,
  className,
}: {
  content: unknown;
  name: string;
  audience: TemplateAudience;
  width?: number;
  className?: string;
}) {
  const design = templateDesign(content);
  const siteName = audience === 'platform' ? 'Go Worship' : 'Your church';
  const text = templateText(content, siteName, audience);
  const photos = templatePhotos(content);

  return (
    <svg
      viewBox={`0 0 ${width} ${HEIGHT}`}
      preserveAspectRatio="xMidYMin slice"
      role="img"
      aria-label={`Preview of the ${name} template`}
      className={cn('block w-full bg-white', className)}
    >
      <foreignObject width={width} height={HEIGHT}>
        <div inert className="h-full w-full bg-[#fafbff] text-left" style={designVars(design, design.primary ?? '#263C87', design.accent ?? '#FAA320')}>
          <TemplateHero
            layout={design.layout}
            text={text}
            title={text.title ?? siteName}
            photos={photos}
            actions={
              <span className="rounded-full bg-white px-8 py-4 text-[16px] font-bold text-[#111]">
                Sign in to your account
              </span>
            }
          />
          <div className="px-6 py-12">
            <TemplateFeatures layout={design.layout} features={text.features} photo={photos.detail} />
          </div>
        </div>
      </foreignObject>
    </svg>
  );
}
