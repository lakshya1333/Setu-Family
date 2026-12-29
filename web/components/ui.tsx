import { cva, type VariantProps } from "class-variance-authority";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

const button = cva("inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50", {
  variants: {
    variant: {
      primary: "bg-navy text-ivory hover:bg-navy/85",
      secondary: "border border-line bg-white/60 hover:bg-cream",
      ghost: "text-muted hover:bg-cream hover:text-navy",
      danger: "text-clay hover:bg-clay/10",
    },
    size: { md: "min-h-11 px-4 text-sm", sm: "min-h-9 px-3 text-[13px]" },
  },
  defaultVariants: { variant: "primary", size: "md" },
});

export const cn = (...c: Parameters<typeof clsx>) => twMerge(clsx(...c));

export function Button({ className, variant, size, ...props }: React.ComponentProps<"button"> & VariantProps<typeof button>) {
  return <button type="button" className={cn(button({ variant, size }), className)} {...props} />;
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border border-clay/40 bg-clay/5 px-4 py-3 text-sm">
      <p className="flex-1 basis-60">{message}</p>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Retry</Button>}
    </div>
  );
}

export function PageTitle({ title, children }: { title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mb-7">
      <h1 className="font-serif text-4xl leading-tight text-balance sm:text-5xl">{title}</h1>
      {children && <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">{children}</p>}
    </header>
  );
}
