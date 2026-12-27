import { ChevronDown, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Info, TriangleAlert, X, type LucideIcon } from 'lucide-react';
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { Link } from 'react-router';
import { useT } from '@/core/react';
import { initials, type AvatarColour } from '@/core/session';

export type IconType = LucideIcon;
export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

/* ---- Buttons ---- */

type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';
interface ButtonLook {
  variant?: ButtonVariant;
  icon?: IconType;
  full?: boolean;
}
export function Button({
  variant = 'secondary',
  icon: Icon,
  full,
  className,
  children,
  ...rest
}: ButtonLook & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      className={cx('ll-button', `ll-button--${variant}`, full && 'll-button--full', className)}
    >
      {Icon && <Icon size={20} aria-hidden />}
      {children}
    </button>
  );
}

/** A link that looks like a button. Use it whenever the action is "go to another page". */
export function ButtonLink({
  to,
  variant = 'secondary',
  icon: Icon,
  full,
  className,
  children,
}: ButtonLook & { to: string; className?: string; children: ReactNode }) {
  return (
    <Link to={to} className={cx('ll-button', `ll-button--${variant}`, full && 'll-button--full', className)}>
      {Icon && <Icon size={20} aria-hidden />}
      {children}
    </Link>
  );
}

/** An icon alone. `label` is required because it is all a screen reader gets. */
export function IconButton({
  icon: Icon,
  label,
  variant = 'quiet',
  className,
  ...rest
}: { icon: IconType; label: string; variant?: ButtonVariant } & Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-label' | 'children'
>) {
  return (
    <button
      type="button"
      title={label}
      {...rest}
      aria-label={label}
      className={cx('ll-button', 'll-button--icon', `ll-button--${variant}`, className)}
    >
      <Icon size={22} aria-hidden />
    </button>
  );
}

/* ---- Containers ---- */

export function Card({
  title,
  action,
  variant = 'panel',
  flush,
  className,
  children,
}: {
  title?: ReactNode;
  /** Sits opposite the title: a Tag, link or small button. */
  action?: ReactNode;
  variant?: 'panel' | 'plate';
  /** No inner padding, for cards made of ListRow. */
  flush?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={title ? id : undefined}
      className={cx('ll-card', variant === 'plate' && 'll-card--plate', flush && 'll-card--flush', className)}
    >
      {(title || action) && (
        <div className="ll-card__head">
          {title && <h2 id={id}>{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Tag({ tone = 'neutral', children }: { tone?: 'neutral' | 'demo' | 'ok'; children: ReactNode }) {
  return <span className={cx('ll-tag', tone !== 'neutral' && `ll-tag--${tone}`)}>{children}</span>;
}

/** Marks anything simulated. Always sits next to the thing it describes. */
export function DemoTag() {
  return <Tag tone="demo">{useT()('common.demo')}</Tag>;
}

const bannerIcons = { info: Info, warn: TriangleAlert, danger: CircleAlert, ok: CircleCheck };
export function Banner({
  tone = 'info',
  title,
  children,
  live,
}: {
  tone?: keyof typeof bannerIcons;
  title?: string;
  children?: ReactNode;
  /** Set when the banner appears in response to something, so that it is read out. */
  live?: boolean;
}) {
  const Icon = bannerIcons[tone];
  return (
    <div className={cx('ll-banner', tone !== 'info' && `ll-banner--${tone}`)} role={live ? 'status' : undefined}>
      <Icon size={22} aria-hidden />
      <div className="ll-banner__body">
        {title && <strong>{title}</strong>}
        {children}
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: IconType;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="ll-empty">
      <span className="ll-empty__icon"><Icon size={28} aria-hidden /></span>
      <h2>{title}</h2>
      {children && <div className="ll-muted ll-stack-s">{children}</div>}
      {action}
    </div>
  );
}

/* ---- Page header ---- */

/** The shell fills this with links between the parts of an area, such as chats and community. */
export const AreaTabs = createContext<ReactNode>(null);

/** Every page starts with one. It holds the page's only h1 and sets the window title. */
export function PageHeader({
  title,
  intro,
  back,
  actions,
  children,
}: {
  title: string;
  intro?: ReactNode;
  /** Path of the parent page, for pages below a module's front page. */
  back?: { to: string; label: string };
  actions?: ReactNode;
  /** Front pages only: stands in the coloured band, under the title. */
  children?: ReactNode;
}) {
  useDocumentTitle(title);
  const tabs = useContext(AreaTabs);
  return (
    <header className={cx('ll-page-header', !back && 'll-page-header--band')}>
      {back && (
        <div className="ll-page-header__back">
          <Link to={back.to}><ChevronLeft size={20} aria-hidden className="ll-flip" />{back.label}</Link>
        </div>
      )}
      <div className="ll-page-header__text">
        <h1 tabIndex={-1}>{title}</h1>
        {intro && <p>{intro}</p>}
      </div>
      {actions && <div className="ll-row">{actions}</div>}
      {!back && (tabs || children) && <div className="ll-page-header__tabs ll-stack-s">{tabs}{children}</div>}
    </header>
  );
}

export function useDocumentTitle(title: string) {
  const t = useT();
  const app = t('common.appName');
  useEffect(() => {
    document.title = title === app ? app : `${title} | ${app}`;
  }, [title, app]);
}

/* ---- Rows ---- */

type Area = 'people' | 'news' | 'enjoy' | 'learn' | 'health';
export type Tint = Area | `${Area}-soft` | 'market' | 'help' | 'works' | 'community' | 'help-soft' | 'works-soft';

/** A row in a <ul className="ll-list">. Becomes a link with `to`, a button with `onClick`. */
export function ListRow({
  icon: Icon,
  tint,
  start,
  title,
  detail,
  end,
  to,
  onClick,
}: {
  icon?: IconType;
  /** The colour behind the icon. */
  tint?: Tint;
  /** Instead of an icon: an Avatar, for example. */
  start?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  end?: ReactNode;
  to?: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      {start ?? (Icon && <span className={cx('ll-icon-ring', tint && !tint.endsWith('-soft') && 'll-icon-ring--solid')} style={tint && ({ '--tint': `var(--${tint})` } as CSSProperties)}><Icon size={22} aria-hidden /></span>)}
      <span className="ll-list-row__body">
        <span className="ll-list-row__title">{title}</span>
        {detail && <span className="ll-list-row__detail">{detail}</span>}
      </span>
      {(end || to) && (
        <span className="ll-list-row__end">
          {end}
          {to && <ChevronRight size={20} aria-hidden className="ll-flip" />}
        </span>
      )}
    </>
  );
  return (
    <li>
      {to ? (
        <Link className="ll-list-row" to={to}>{inner}</Link>
      ) : onClick ? (
        <button type="button" className="ll-list-row" onClick={onClick}>{inner}</button>
      ) : (
        <div className="ll-list-row">{inner}</div>
      )}
    </li>
  );
}

/** Decorative: always show or label the name next to it. */
export function Avatar({ name, colour, size = 44 }: { name: string; colour: AvatarColour; size?: number }) {
  return (
    <span
      aria-hidden
      className="ll-avatar"
      data-initials={initials(name)}
      style={{ width: size, height: size, fontSize: size * 0.4, background: `var(--avatar-${colour})` }}
    />
  );
}

/* ---- Fields ---- */

interface FieldProps {
  label: string;
  hint?: ReactNode;
  /** Shown under the field and read out. The field is marked invalid. */
  error?: string;
  /** Adds "(Optional)" to the label. */
  optional?: boolean;
}
function useField({ hint, error }: Pick<FieldProps, 'hint' | 'error'>, givenId?: string) {
  const auto = useId();
  const id = givenId ?? auto;
  return {
    id,
    describedBy: cx(hint ? `${id}-hint` : undefined, error ? `${id}-error` : undefined) || undefined,
  };
}
function FieldFrame({ id, label, hint, error, optional, children }: FieldProps & { id: string; children: ReactNode }) {
  const t = useT();
  return (
    <div className="ll-field">
      <label className="ll-field__label" htmlFor={id}>
        {label} {optional && <span>({t('common.optional')})</span>}
      </label>
      {hint && <div id={`${id}-hint`} className="ll-field__hint">{hint}</div>}
      {children}
      {error && (
        <div id={`${id}-error`} className="ll-field__error" role="alert">
          <CircleAlert size={18} aria-hidden />{error}
        </div>
      )}
    </div>
  );
}

export function TextField({
  label,
  hint,
  error,
  optional,
  id: givenId,
  className,
  type = 'text',
  ...rest
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const t = useT();
  const { id, describedBy } = useField({ hint, error }, givenId);
  const [shown, setShown] = useState(false);
  const secret = type === 'password';
  return (
    <FieldFrame {...{ id, label, hint, error, optional }}>
      <div className="ll-field__control">
        <input
          {...rest}
          id={id}
          type={secret && shown ? 'text' : type}
          className={cx('ll-input', className)}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
        />
        {secret && (
          <Button onClick={() => setShown(!shown)} aria-pressed={shown} aria-controls={id}>
            {shown ? t('common.hide') : t('common.show')}
          </Button>
        )}
      </div>
    </FieldFrame>
  );
}

export function TextArea({
  label,
  hint,
  error,
  optional,
  id: givenId,
  className,
  ...rest
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { id, describedBy } = useField({ hint, error }, givenId);
  return (
    <FieldFrame {...{ id, label, hint, error, optional }}>
      <textarea
        {...rest}
        id={id}
        className={cx('ll-input', className)}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
      />
    </FieldFrame>
  );
}

export function Select({
  label,
  hint,
  error,
  optional,
  id: givenId,
  options,
  ...rest
}: FieldProps & { options: { value: string; label: string }[] } & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'>) {
  const { id, describedBy } = useField({ hint, error }, givenId);
  return (
    <FieldFrame {...{ id, label, hint, error, optional }}>
      <div className="ll-select">
        <select {...rest} id={id} className="ll-input" aria-describedby={describedBy} aria-invalid={error ? true : undefined}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown size={20} aria-hidden />
      </div>
    </FieldFrame>
  );
}

export function Switch({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <label className="ll-switch">
      <span className="ll-switch__text">
        <span className="ll-field__label" id={id}>{label}</span>
        {hint && <span className="ll-field__hint" id={`${id}h`}>{hint}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        aria-labelledby={id}
        aria-describedby={hint ? `${id}h` : undefined}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}

export function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="ll-check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

/** Pick one of a few short options. Use Select for more than five. */
export function SegmentedControl<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="ll-segments">
      <legend>{label}</legend>
      <div className="ll-segments__track">
        {options.map((o) => (
          <label key={o.value} className="ll-segments__option">
            <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Switches between views of the same page. Left and right arrows move between tabs. */
export function Tabs({ label, tabs }: { label: string; tabs: { id: string; label: string; content: ReactNode }[] }) {
  const base = useId();
  const [selected, setSelected] = useState(tabs[0]?.id);
  const list = useRef<HTMLDivElement>(null);
  const current = tabs.find((x) => x.id === selected) ?? tabs[0];
  if (!current) return null;
  const onKeyDown = (e: KeyboardEvent) => {
    const i = tabs.indexOf(current);
    const rtl = document.documentElement.dir === 'rtl';
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
    const next =
      e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : step ? (i + step + tabs.length) % tabs.length : undefined;
    if (next === undefined) return;
    e.preventDefault();
    setSelected(tabs[next]!.id);
    (list.current?.children[next] as HTMLElement | undefined)?.focus();
  };
  return (
    <div>
      <div className="ll-tabs__list" role="tablist" aria-label={label} ref={list} onKeyDown={onKeyDown}>
        {tabs.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            id={`${base}-${x.id}`}
            className="ll-tabs__tab"
            aria-selected={x === current}
            aria-controls={`${base}-panel`}
            tabIndex={x === current ? 0 : -1}
            onClick={() => setSelected(x.id)}
          >
            {x.label}
          </button>
        ))}
      </div>
      <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-${current.id}`} tabIndex={0} className="ll-tabs__panel">
        {current.content}
      </div>
    </div>
  );
}

/* ---- Dialog ---- */

/** Render it only while open: `{open && <Dialog ... />}`. Escape and the close button call onClose. */
export function Dialog({
  title,
  onClose,
  actions,
  children,
}: {
  title: string;
  onClose: () => void;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="ll-dialog"
      aria-labelledby={id}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
    >
      <div className="ll-dialog__inner">
        <div className="ll-dialog__head">
          <h2 id={id}>{title}</h2>
          <IconButton icon={X} label={t('common.close')} onClick={onClose} />
        </div>
        {children}
        {actions && <div className="ll-dialog__actions">{actions}</div>}
      </div>
    </dialog>
  );
}

/* ---- Progress ---- */

/** Real progress only. `label` names what is being measured. */
export function ProgressRing({
  value,
  max = 100,
  size = 72,
  label,
  children,
}: {
  value: number;
  max?: number;
  size?: number;
  label: string;
  /** Text in the middle, such as "3 of 8". */
  children?: ReactNode;
}) {
  const share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const width = Math.max(5, size * 0.1);
  const r = (size - width) / 2;
  const length = 2 * Math.PI * r;
  return (
    <span
      className="ll-ring"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(max, Math.max(0, value))}
    >
      <svg width={size} height={size} fill="none" strokeWidth={width} aria-hidden>
        <circle className="ll-ring__track" cx={size / 2} cy={size / 2} r={r} />
        {share > 0 && (
          <circle
            className="ll-ring__value"
            cx={size / 2}
            cy={size / 2}
            r={r}
            strokeLinecap="round"
            strokeDasharray={length}
            strokeDashoffset={length * (1 - share)}
          />
        )}
      </svg>
      {children && <span className="ll-ring__text">{children}</span>}
    </span>
  );
}

/** One tile among several to choose from. Put it in `<ul className="ll-choices">`; `data-large` for the few that matter most. */
export function Choice({ icon: Icon, tint, title, detail, to, onClick }: { icon?: IconType; tint?: Tint; title: string; detail?: string; to?: string; onClick?: () => void }) {
  const inner = <>{Icon && <Icon size={26} aria-hidden />}<span>{title}{detail && <span className="ll-list-row__detail"><br />{detail}</span>}</span></>;
  const style = tint && ({ '--tint': `var(--${tint})` } as CSSProperties);
  return <li>{to ? <Link to={to} className="ll-choice" style={style}>{inner}</Link> : <button type="button" className="ll-choice" style={style} onClick={onClick}>{inner}</button>}</li>;
}
