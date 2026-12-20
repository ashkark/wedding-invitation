import React, { useEffect, useRef, useState } from "react";
import { X, CheckCircle2, AlertCircle, Info, Check, ChevronDown } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useUiStore } from "@/stores/uiStore";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  disabled,
  ...props
}) => {
  const variants = {
    primary: "bg-forest text-ivory hover:bg-forest-light shadow-sm",
    secondary: "bg-gold text-charcoal hover:bg-gold-soft font-semibold",
    outline: "border border-forest/30 text-forest hover:bg-forest/5",
    ghost: "text-charcoal hover:bg-forest/5",
    danger: "bg-red-700 text-white hover:bg-red-800",
  };
  const sizes = {
    sm: "px-3.5 py-1.5 text-xs",
    md: "px-5 py-2.5 text-sm",
    lg: "px-7 py-3.5 text-base",
  };
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
};

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, children, ...props }) => (
  <div className={cn("editorial-card p-6", className)} {...props}>
    {children}
  </div>
);

export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: "forest" | "gold" | "sage" | "rose" | "neutral";
  className?: string;
}> = ({ children, variant = "neutral", className }) => {
  const styles = {
    forest: "bg-forest text-ivory",
    gold: "bg-gold/20 text-gold-deep border border-gold/40",
    sage: "bg-sage-soft text-forest",
    rose: "bg-rose-dusty/40 text-charcoal",
    neutral: "bg-ivory-warm text-charcoal/80 border border-gold/20",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", styles[variant], className)}>
      {children}
    </span>
  );
};

export const Input: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }
> = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }>(
  ({ label, error, className, ...props }, ref) => (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-medium uppercase tracking-wider text-charcoal/70">{label}</label>}
      <input
        ref={ref}
        className={cn(
          "w-full rounded-xl border border-gold/30 bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal/40 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15",
          error && "border-red-500",
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
);

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }
>(({ label, error, className, ...props }, ref) => (
  <div className="space-y-1.5">
    {label && <label className="block text-xs font-medium uppercase tracking-wider text-charcoal/70">{label}</label>}
    <textarea
      ref={ref}
      className={cn(
        "w-full rounded-xl border border-gold/30 bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal/40 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15",
        error && "border-red-500",
        className
      )}
      {...props}
    />
    {error && <p className="text-xs text-red-600">{error}</p>}
  </div>
));

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }
>(({ label, className, children, value, defaultValue, onChange, name, disabled, ...props }, ref) => {
  const [open, setOpen] = useState(false);
  const [internalVal, setInternalVal] = useState<string>(
    String(value ?? defaultValue ?? "")
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const nativeRef = useRef<HTMLSelectElement | null>(null);

  const options = React.Children.toArray(children)
    .filter((child): child is React.ReactElement<any> => React.isValidElement(child))
    .map((child) => ({
      value: String(child.props.value ?? ""),
      label: String(child.props.children ?? child.props.value ?? ""),
      disabled: Boolean(child.props.disabled),
    }));

  const currentVal = value !== undefined ? String(value) : internalVal;
  const selectedOpt =
    options.find((o) => o.value === currentVal) || options[0];

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onEsc);
    };
  }, []);

  const choose = (nextVal: string) => {
    setInternalVal(nextVal);
    if (nativeRef.current) {
      nativeRef.current.value = nextVal;
    }
    onChange?.({
      target: { value: nextVal, name: name || "" },
      currentTarget: { value: nextVal, name: name || "" },
    } as unknown as React.ChangeEvent<HTMLSelectElement>);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative space-y-1.5">
      {label && (
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal/70">
          {label}
        </label>
      )}
      <select
        ref={(node) => {
          nativeRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) (ref as React.MutableRefObject<HTMLSelectElement | null>).current = node;
        }}
        name={name}
        value={currentVal}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          setInternalVal(e.target.value);
          onChange?.(e);
        }}
        className="sr-only"
        {...props}
      >
        {children}
      </select>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-xl border bg-white/95 py-2.5 pl-3.5 pr-3 text-left text-sm font-medium text-charcoal shadow-sm transition-all",
          open ? "border-forest ring-2 ring-forest/15" : "border-gold/30 hover:border-forest/55",
          disabled && "cursor-not-allowed opacity-50 bg-ivory-warm",
          className
        )}
      >
        <span className="truncate">{selectedOpt?.label || "Select..."}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-charcoal/55 transition-transform duration-200",
            open && "rotate-180 text-forest"
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-gold/30 bg-white/95 p-1.5 shadow-2xl backdrop-blur-md"
        >
          {options.map((opt) => {
            const active = opt.value === currentVal;
            return (
              <button
                key={`${opt.value}-${opt.label}`}
                type="button"
                role="option"
                disabled={opt.disabled}
                aria-selected={active}
                onClick={() => choose(opt.value)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors",
                  active
                    ? "bg-forest font-medium text-ivory shadow-sm"
                    : "text-charcoal hover:bg-ivory-warm",
                  opt.disabled && "opacity-40 cursor-not-allowed"
                )}
              >
                <span className="truncate">{opt.label}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0 text-gold" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  size?: "md" | "lg" | "xl";
  children: React.ReactNode;
}> = ({ open, onClose, title, size = "lg", children }) => {
  if (!open) return null;
  const maxW = { md: "max-w-lg", lg: "max-w-3xl", xl: "max-w-5xl" }[size];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className={cn("relative max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-gold/30 bg-ivory-paper p-6 shadow-2xl", maxW)}>
        <div className="mb-4 flex items-center justify-between border-b border-gold/20 pb-3">
          <h3 className="font-serif text-2xl font-semibold text-forest">{title}</h3>
          <button onClick={onClose} aria-label="Close modal" className="rounded-full p-1.5 text-charcoal/60 hover:bg-forest/10 hover:text-forest">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const Drawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-charcoal/40 backdrop-blur-xs" role="dialog" aria-modal="true">
      <div className="h-full w-full max-w-md overflow-y-auto border-l border-gold/30 bg-ivory-paper p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between border-b border-gold/20 pb-3">
          <h3 className="font-serif text-2xl font-semibold text-forest">{title}</h3>
          <button onClick={onClose} aria-label="Close drawer" className="rounded-full p-1.5 hover:bg-forest/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const Tabs: React.FC<{
  tabs: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
}> = ({ tabs, active, onChange }) => (
  <div className="flex flex-wrap gap-1.5 border-b border-gold/25 pb-2">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        type="button"
        onClick={() => onChange(tab.id)}
        className={cn(
          "rounded-full px-4 py-1.5 text-xs font-medium transition-all",
          active === tab.id ? "bg-forest text-ivory" : "text-charcoal/70 hover:bg-forest/5 hover:text-forest"
        )}
      >
        {tab.label}
      </button>
    ))}
  </div>
);

export const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn("animate-pulse rounded-xl bg-ivory-warm", className)} />
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gold/40 bg-ivory-paper px-6 py-14 text-center">
    {icon && <div className="mb-3 rounded-full bg-forest/10 p-3 text-forest">{icon}</div>}
    <h3 className="font-serif text-2xl font-semibold text-forest">{title}</h3>
    <p className="mt-1.5 max-w-md text-sm text-charcoal/70">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = "Confirm", onConfirm, onCancel }) => (
  <Modal open={open} onClose={onCancel} title={title} size="md">
    <p className="text-sm text-charcoal/80">{message}</p>
    <div className="mt-6 flex justify-end gap-3">
      <Button variant="ghost" onClick={onCancel}>Cancel</Button>
      <Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button>
    </div>
  </Modal>
);

export const ToastViewport: React.FC = () => {
  const { toasts, dismissToast } = useUiStore();
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg",
            toast.variant === "success" && "border-forest/30 bg-forest text-ivory",
            toast.variant === "error" && "border-red-300 bg-red-800 text-white",
            toast.variant === "info" && "border-gold/40 bg-ivory-paper text-charcoal"
          )}
        >
          {toast.variant === "success" && <CheckCircle2 className="h-4 w-4 shrink-0 text-gold" />}
          {toast.variant === "error" && <AlertCircle className="h-4 w-4 shrink-0" />}
          {toast.variant === "info" && <Info className="h-4 w-4 shrink-0 text-forest" />}
          <span>{toast.title}</span>
          <button onClick={() => dismissToast(toast.id)} className="ml-2 opacity-70 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
