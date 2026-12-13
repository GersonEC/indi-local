"use client";

import { format, isValid, parse } from "date-fns";
import { CalendarIcon, Sparkles } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import Link from "next/link";
import { it } from "react-day-picker/locale";
import { tripPreferences } from "@/components/milano/preferences";
import { Button, buttonVariants } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  AVAILABILITY,
  BUDGETS,
  CITY,
  DAYS,
  FOLLOWERS,
  GROUPS,
  INTERESTS,
  LANGUAGES,
  LOCAL_TYPES,
  MEETS,
  OFFERS,
  PACES,
  PLATFORMS,
  PRICE_MODES,
  PROMPTS,
  SECRET_EXAMPLE,
  TRANSPORTS,
  type Answers,
  type Group,
  type Interest,
  type Offer,
  groupMax,
  progressFor,
  sizeFor,
  stepMeta,
  toggleItem,
  tripCityName,
  tripMapHref,
  tripStops,
} from "./copy";
import { CityField } from "./city-field";
import { placeForSlug, type Place } from "./city-search";
import { CityWaitlist } from "./city-waitlist";
import type { Onboarding } from "./use-onboarding";

export const raisedShadow =
  "shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_3px_rgb(0_0_0/0.05),0_4px_10px_-4px_rgb(0_0_0/0.05)]";

const raisedHover =
  "hover:shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_3px_rgb(0_0_0/0.07),0_8px_16px_-6px_rgb(0_0_0/0.1)]";

const controlClass =
  "onb-field h-12 w-full scroll-mt-24 rounded-xl bg-card px-3.5 text-base shadow-none pointer-fine:text-base md:text-base";

const primaryBtn = "onb-press h-12 w-full rounded-full px-5 text-base";

const textBtn = "onb-press h-11 px-3 text-sm font-medium text-foreground";

const secondaryBtn = "onb-press h-12 w-full rounded-full bg-card px-5 text-base";

type ChoiceOption = { value: string; label: string; hint?: string };

export function ProgressHeader({ step }: { step: Onboarding["step"] }) {
  const progress = progressFor(step);
  const scale = progress.total === 0 ? 0 : progress.current / progress.total;
  return (
    <div className="mb-6">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <p className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
          Indi · {progress.label}
        </p>
        {progress.current === 0 ? (
          <p className="text-sm text-muted-foreground">Meno di un minuto</p>
        ) : (
          <p className="min-w-[4.75rem] text-right text-sm text-muted-foreground tabular-nums">
            {progress.current} di {progress.total}
          </p>
        )}
      </div>
      <div
        className="h-[3px] overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.current}
        aria-label={`${progress.label}, ${progress.current} di ${progress.total}`}
      >
        <div
          className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
          style={{ transform: `scaleX(${scale})` }}
        />
      </div>
    </div>
  );
}

function StepMotion({ step, children }: { step: string; children: ReactNode }) {
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
  }, []);

  return (
    <StepEnter key={step} mounted={mounted}>
      {children}
    </StepEnter>
  );
}

function StepEnter({ mounted, children }: { mounted: RefObject<boolean>; children: ReactNode }) {
  const [animate] = useState(() => mounted.current);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!animate) return;
    const root = ref.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    const fine = window.matchMedia("(pointer: fine)").matches;
    const field = fine
      ? root.querySelector<HTMLElement>(
          'input:not([type="hidden"]):not([type="file"]):not([type="date"]):not([data-no-autofocus]), textarea',
        )
      : null;
    const title = root.querySelector<HTMLElement>("[data-step-title]");
    (field ?? title)?.focus({ preventScroll: true });
  }, [animate]);

  return (
    <div ref={ref} className={cn("scroll-mt-24", animate && "onb-step-in")}>
      {children}
    </div>
  );
}

function ChoiceGroup({
  name,
  field,
  legend,
  options,
  value,
  values,
  multiple,
  layout,
  density,
  auto,
  invalid,
  message,
  onPick,
  children,
}: {
  name: string;
  field: string;
  legend?: string;
  options: readonly ChoiceOption[];
  value?: string;
  values?: readonly string[];
  multiple?: boolean;
  layout: "stack" | "wrap";
  density: "lg" | "md";
  auto?: boolean | ((value: string) => boolean);
  invalid?: boolean;
  message?: string;
  onPick: (value: string, advance: boolean) => void;
  children?: ReactNode;
}) {
  const layoutClass =
    layout === "wrap" ? "flex flex-wrap gap-2" : density === "lg" ? "flex flex-col gap-3" : "flex flex-col gap-2";

  function advanceOnPointer(optionValue: string, event: PointerEvent) {
    if (multiple) return;
    if (event.pointerType !== "mouse" && event.pointerType !== "touch" && event.pointerType !== "pen") return;
    const should = typeof auto === "function" ? auto(optionValue) : Boolean(auto);
    if (should) onPick(optionValue, true);
  }

  const choices = options.map((option) => {
    const checked = multiple ? Boolean(values?.includes(option.value)) : value === option.value;
    const mark = cn(
      "mt-0.5 size-5 shrink-0 focus-visible:ring-0",
      checked
        ? "border-primary-foreground bg-primary-foreground text-primary data-checked:border-primary-foreground! data-checked:bg-primary-foreground! data-checked:text-primary! [&_[data-slot=radio-group-indicator]>span]:bg-primary!"
        : "border-foreground/40 bg-transparent",
    );
    return (
      <Label
        key={option.value}
        onPointerUp={(event) => advanceOnPointer(option.value, event)}
        className={cn(
          "onb-press cursor-pointer items-start text-left text-base font-normal select-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foreground",
          layout === "wrap"
            ? "inline-flex max-w-full min-h-11 items-center gap-2 rounded-full px-3.5 py-2"
            : density === "lg"
              ? "flex min-h-14 w-full gap-3 rounded-2xl px-4 py-3.5"
              : "flex min-h-11 w-full gap-3 rounded-xl px-3.5 py-2.5",
          checked
            ? "border border-transparent bg-primary text-primary-foreground shadow-none"
            : layout === "wrap"
              ? "border border-border bg-card text-foreground"
              : cn("border border-transparent bg-card text-foreground", raisedShadow, raisedHover),
        )}
      >
        {multiple ? (
          <Checkbox
            className={mark}
            checked={checked}
            onCheckedChange={() => onPick(option.value, false)}
            onClick={(event) => event.stopPropagation()}
          />
        ) : (
          <RadioGroupItem className={mark} value={option.value} />
        )}
        <span className="min-w-0">
          <span className="block text-base leading-snug font-medium">{option.label}</span>
          {option.hint && layout !== "wrap" ? (
            <span
              className={cn(
                "mt-1 block text-sm leading-snug font-normal text-pretty",
                checked ? "text-primary-foreground/80" : "text-muted-foreground",
              )}
            >
              {option.hint}
            </span>
          ) : null}
        </span>
      </Label>
    );
  });

  return (
    <fieldset
      id={`field-${field}`}
      aria-invalid={invalid || undefined}
      aria-describedby={message ? "onboarding-error" : undefined}
      className="m-0 min-w-0 scroll-mt-24 border-0 p-0"
    >
      {legend ? (
        <legend className="mb-2 text-base font-medium">{legend}</legend>
      ) : (
        <legend className="sr-only">{name}</legend>
      )}
      {multiple ? (
        <div className={layoutClass}>{choices}</div>
      ) : (
        <RadioGroup className={layoutClass} value={value ?? ""} onValueChange={(next) => onPick(next, false)}>
          {choices}
        </RadioGroup>
      )}
      {children}
      {message ? (
        <p id="onboarding-error" role="alert" className="mt-2 text-sm leading-snug text-pretty text-destructive">
          {message}
        </p>
      ) : null}
    </fieldset>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p id="onboarding-error" role="alert" className="mt-2 text-sm leading-snug text-pretty text-destructive">
      {message}
    </p>
  );
}

function dateFromIso(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = parse(value, "yyyy-MM-dd", new Date());
  return isValid(date) ? date : undefined;
}

function DateField({
  id,
  label,
  value,
  disabled,
  invalid,
  describedBy,
  align,
  fromDate,
  toDate,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  align: "start" | "end";
  fromDate?: Date;
  toDate?: Date;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = dateFromIso(value);
  const blocked = [
    ...(fromDate ? [{ before: fromDate }] : []),
    ...(toDate ? [{ after: toDate }] : []),
  ];

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            id={id}
            variant="outline"
            disabled={disabled}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className="onb-press h-12 w-full justify-between rounded-full bg-card px-4 text-base font-normal shadow-none hover:bg-card pointer-fine:text-base md:text-base"
          >
            {selected ? format(selected, "dd/MM/yyyy") : <span className="text-muted-foreground">dd/mm/yyyy</span>}
            <CalendarIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align={align}>
          <Calendar
            mode="single"
            locale={it}
            captionLayout="dropdown"
            selected={selected}
            defaultMonth={selected}
            disabled={blocked.length ? blocked : undefined}
            onSelect={(date) => {
              if (!date) return;
              onChange(format(date, "yyyy-MM-dd"));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

function TextControl({
  id,
  label,
  hint,
  error,
  className,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  ...props
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  className?: string;
} & Omit<ComponentProps<typeof Input>, "id" | "className">) {
  return (
    <div>
      <Label htmlFor={id} className="mb-2">
        {label}
      </Label>
      <Input
        id={id}
        className={cn(controlClass, className)}
        aria-invalid={error ? true : ariaInvalid}
        aria-describedby={error ? "onboarding-error" : ariaDescribedBy}
        {...props}
      />
      {hint ? <p className="mt-2 text-sm leading-snug text-pretty text-muted-foreground">{hint}</p> : null}
      <FieldError message={error} />
    </div>
  );
}

function Actions({
  flow,
  submitLabel = "Continua",
  showSubmit = true,
  submitDisabled = false,
  submitDescribedBy,
  skipLabel = "Salta",
}: {
  flow: Onboarding;
  submitLabel?: string;
  showSubmit?: boolean;
  submitDisabled?: boolean;
  submitDescribedBy?: string;
  skipLabel?: string;
}) {
  return (
    <div className="-mx-5 mt-8 border-t border-border bg-background px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {showSubmit ? (
        <Button type="submit" className={primaryBtn} disabled={submitDisabled} aria-describedby={submitDescribedBy}>
          {submitLabel}
        </Button>
      ) : null}
      <div className={cn("flex items-center justify-between", showSubmit && "mt-1")}>
        <Button type="button" variant="ghost" className={textBtn} onClick={flow.back} disabled={flow.index === 0}>
          Indietro
        </Button>
        {flow.optional ? (
          <Button type="button" variant="ghost" className={textBtn} onClick={flow.skip}>
            {skipLabel}
          </Button>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}

function OpenCities({ answers, variant = "default" }: { answers: Answers; variant?: "default" | "outline" }) {
  const href = tripMapHref(answers);
  const label = href ? `Apri la mappa di ${tripCityName(answers)}` : "Scegli la città";
  return (
    <Button asChild variant={variant} className={variant === "outline" ? secondaryBtn : primaryBtn}>
      <Link href={href ?? "/cities"}>{label}</Link>
    </Button>
  );
}

/**
 * The way out of onboarding. A visitor who gave interests gets the main button
 * to have the assistant plan their itinerary from the passport; the cities
 * list stays one tap away. Without interests it is just the cities list.
 */
function FinishButtons({ answers }: { answers: Answers }) {
  const href = tripMapHref(answers);
  if (!href || !tripPreferences(answers)) return <OpenCities answers={answers} />;
  return (
    <div className="grid gap-2">
      <Button asChild className={primaryBtn}>
        <Link href={`${href}?assistant=itinerary`}>
          <Sparkles aria-hidden="true" className="size-4" />
          Create your itinerary with AI
        </Link>
      </Button>
      <OpenCities answers={answers} variant="outline" />
    </div>
  );
}

function Restart({ onReset }: { onReset: () => void }) {
  return (
    <Button type="button" variant="ghost" className={textBtn} onClick={onReset}>
      Ricomincia
    </Button>
  );
}

export function StepScreen({ flow }: { flow: Onboarding }) {
  const meta = stepMeta(flow.step, flow.answers);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void flow.submit();
  }

  return (
    <StepMotion step={`${flow.epoch}-${flow.step}`}>
      {flow.optional ? (
        <p className="mb-2 text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
          Facoltativa
        </p>
      ) : null}
      <h1
        id="onboarding-title"
        data-step-title
        tabIndex={-1}
        className="scroll-mt-24 text-[2rem] leading-[1.15] font-semibold tracking-[-0.02em] text-balance text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground"
      >
        {meta.title}
      </h1>
      <p className="mt-4 max-w-[65ch] text-base leading-normal text-pretty text-muted-foreground">{meta.lede}</p>
      <form className="mt-6" noValidate onSubmit={onSubmit}>
        <StepFields flow={flow} />
        <StepActions flow={flow} />
      </form>
    </StepMotion>
  );
}

function messageFor(flow: Onboarding, field: string) {
  return flow.issue?.field === field ? flow.issue.message : undefined;
}

function dayCount(days?: number) {
  if (days === 1) return "1 giorno";
  if (days === 4) return "4 o più giorni";
  if (days) return `${days} giorni`;
  return null;
}

function CityStep({ flow }: { flow: Onboarding }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Place | null>(null);
  const [asking, setAsking] = useState(false);
  const [round, setRound] = useState(0);
  const message = messageFor(flow, "city");
  const value = pending ?? placeForSlug(flow.answers.city);

  function pick(place: Place) {
    if (place.live && place.slug) {
      setPending(null);
      flow.update({ city: place.slug });
      return;
    }
    setPending(place);
    flow.update({ city: undefined });
    setAsking(true);
  }

  function clear() {
    setPending(null);
    if (flow.answers.city) flow.update({ city: undefined });
  }

  function otherCity() {
    clear();
    setAsking(false);
    setRound((n) => n + 1);
    requestAnimationFrame(() => input.current?.focus());
  }

  return (
    <>
      <CityField
        key={round}
        id="field-city"
        inputRef={input}
        value={value}
        invalid={Boolean(message)}
        describedBy={message ? "onboarding-error" : pending ? "city-closed" : undefined}
        onPick={pick}
        onClear={clear}
      />
      {pending ? (
        <div id="city-closed" className="mt-4 rounded-2xl bg-muted px-4 py-3.5 text-sm leading-snug text-pretty">
          <p>
            {pending.name} non è ancora su INDI. Per continuare, scegli una città aperta come Milano.
          </p>
          <Button
            type="button"
            variant="ghost"
            className={cn(textBtn, "-ml-3 underline underline-offset-4")}
            onClick={() => setAsking(true)}
          >
            Avvisami quando apre
          </Button>
        </div>
      ) : null}
      <FieldError message={message} />
      <CityWaitlist place={pending} open={asking} onClose={() => setAsking(false)} onOtherCity={otherCity} />
      <Actions flow={flow} submitDisabled={Boolean(pending)} submitDescribedBy={pending ? "city-closed" : undefined} />
    </>
  );
}

function StepFields({ flow }: { flow: Onboarding }) {
  const { answers } = flow;
  switch (flow.step) {
    case "city":
      return <CityStep flow={flow} />;
    case "place":
      return (
        <div className="flex flex-col gap-5">
          <TextControl
            id="field-area"
            label="Zona"
            value={answers.area}
            spellCheck={false}
            autoComplete="off"
            data-1p-ignore
            data-lpignore="true"
            error={messageFor(flow, "area")}
            hint="Un quartiere, un mercato, o la zona che conosci a memoria."
            onChange={(event) => flow.onEdit({ area: event.target.value })}
          />
          <TextControl
            id="field-years"
            label="Da quanti anni ci vivi?"
            className="w-32 tabular-nums"
            inputMode="numeric"
            type="number"
            min={0}
            max={90}
            value={answers.years ?? ""}
            spellCheck={false}
            autoComplete="off"
            data-1p-ignore
            data-lpignore="true"
            error={messageFor(flow, "years")}
            hint="Facoltativo."
            onChange={(event) => {
              const raw = event.target.value;
              flow.onEdit({ years: raw === "" ? undefined : Number(raw) });
            }}
          />
        </div>
      );
    case "when":
      return (
        <div className="flex flex-col gap-5">
          <div id="field-dates">
            <div className="grid grid-cols-2 gap-3">
              <DateField
                id="field-from"
                label="Dal"
                align="start"
                value={answers.from}
                disabled={answers.undecided}
                invalid={flow.issue?.field === "dates"}
                describedBy={flow.issue?.field === "dates" ? "onboarding-error" : undefined}
                toDate={dateFromIso(answers.to)}
                onChange={(from) => flow.onEdit({ from, undecided: false })}
              />
              <DateField
                id="field-to"
                label="Al"
                align="end"
                value={answers.to}
                disabled={answers.undecided}
                invalid={flow.issue?.field === "dates"}
                fromDate={dateFromIso(answers.from)}
                onChange={(to) => flow.onEdit({ to, undecided: false })}
              />
            </div>
            <div className="mt-3 flex min-h-11 items-center gap-3">
              <Checkbox
                id="field-undecided"
                className="size-5"
                checked={answers.undecided}
                onCheckedChange={(checked) => flow.onEdit({ undecided: checked === true })}
              />
              <Label htmlFor="field-undecided" className="text-base font-normal">
                Non ho ancora deciso
              </Label>
            </div>
            <FieldError message={messageFor(flow, "dates")} />
          </div>
          <ChoiceGroup
            name="days"
            field="days"
            legend="Quanti giorni"
            options={DAYS.map((day) => ({ value: String(day.value), label: day.label }))}
            value={answers.days ? String(answers.days) : undefined}
            invalid={flow.issue?.field === "days"}
            message={messageFor(flow, "days")}
            onPick={(value) => flow.onEdit({ days: Number(value) as Answers["days"] })}
            layout="stack"
          density="md"
          />
        </div>
      );
    case "who":
      return (
        <div>
          <ChoiceGroup
            name="who"
            field="who"
            options={GROUPS}
            value={answers.group}
            auto={(value) => value === "solo" || value === "couple"}
            invalid={flow.issue?.field === "who"}
            message={messageFor(flow, "who")}
            onPick={(value, advance) => {
              const group = value as Group;
              flow.update({ group, groupSize: sizeFor(group, answers.groupSize) }, advance);
            }}
            layout="stack"
          density="md"
          />
          {answers.group === "friends" || answers.group === "family" ? (
            <Stepper
              value={answers.groupSize}
              min={2}
              max={groupMax(answers.group)}
              onStep={(delta) => flow.bumpGroup(delta)}
            />
          ) : null}
        </div>
      );
    case "interests":
    case "loves":
      return (
        <ChoiceGroup
          name={flow.step}
          field={flow.step}
          multiple
          options={INTERESTS}
          values={answers.interests}
          invalid={flow.issue?.field === flow.step}
          message={messageFor(flow, flow.step)}
          onPick={(value) => flow.onEdit({ interests: toggleItem(answers.interests, value as Interest) })}
          layout="stack"
          density="md"
        />
      );
    case "pace":
      return (
        <ChoiceGroup
          name="pace"
          field="pace"
          options={PACES}
          value={answers.pace}
          auto
          invalid={flow.issue?.field === "pace"}
          message={messageFor(flow, "pace")}
          onPick={(value, advance) => flow.update({ pace: value as Answers["pace"] }, advance)}
          layout="stack"
          density="md"
        />
      );
    case "budget":
      return (
        <ChoiceGroup
          name="budget"
          field="budget"
          options={BUDGETS}
          value={answers.budget}
          auto
          invalid={flow.issue?.field === "budget"}
          message={messageFor(flow, "budget")}
          onPick={(value, advance) => flow.update({ budget: value as Answers["budget"] }, advance)}
          layout="stack"
          density="md"
        />
      );
    case "meet":
      return (
        <ChoiceGroup
          name="meet"
          field="meet"
          options={MEETS}
          value={answers.meet}
          auto
          invalid={flow.issue?.field === "meet"}
          message={messageFor(flow, "meet")}
          onPick={(value, advance) => flow.update({ meet: value as Answers["meet"] }, advance)}
          layout="stack"
          density="md"
        />
      );
    case "transport":
      return (
        <ChoiceGroup
          name="transport"
          field="transport"
          options={TRANSPORTS}
          value={answers.transport}
          auto
          onPick={(value, advance) => flow.update({ transport: value as Answers["transport"] }, advance)}
          layout="stack"
          density="md"
        />
      );
    case "unlock":
      return <UnlockBody flow={flow} />;
    case "bridge":
      return (
        <div className="flex flex-col gap-3">
          <Button type="button" className={primaryBtn} onClick={() => flow.update({ continueLocal: true }, true)}>
            Sì, racconto la mia città
          </Button>
          <Button
            type="button"
            variant="outline"
            className={secondaryBtn}
            onClick={() => flow.update({ continueLocal: false }, true)}
          >
            Per ora basta il viaggio
          </Button>
        </div>
      );
    case "whoLocal":
      return (
        <ChoiceGroup
          name="whoLocal"
          field="whoLocal"
          options={LOCAL_TYPES}
          value={answers.localType}
          auto
          invalid={flow.issue?.field === "whoLocal"}
          message={messageFor(flow, "whoLocal")}
          onPick={(value, advance) => flow.update({ localType: value as Answers["localType"] }, advance)}
          layout="stack"
          density="md"
        />
      );
    case "offers":
      return (
        <ChoiceGroup
          name="offers"
          field="offers"
          multiple
          options={OFFERS}
          values={answers.offers}
          invalid={flow.issue?.field === "offers"}
          message={messageFor(flow, "offers")}
          onPick={(value) => flow.onEdit({ offers: toggleItem(answers.offers, value as Offer) })}
          layout="stack"
          density="md"
        />
      );
    case "secret":
      return (
        <div>
          <Label htmlFor="field-secret" className="mb-2">
            Il posto, in una o due frasi
          </Label>
          <Textarea
            id="field-secret"
            className={cn(controlClass, "h-auto min-h-36 resize-none py-3")}
            value={answers.secret}
            autoCapitalize="sentences"
            spellCheck
            autoComplete="off"
            data-1p-ignore
            data-lpignore="true"
            aria-invalid={flow.issue?.field === "secret" || undefined}
            aria-describedby={flow.issue?.field === "secret" ? "onboarding-error" : undefined}
            onChange={(event) => flow.onEdit({ secret: event.target.value })}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <p className="mt-2 text-sm leading-snug text-pretty text-muted-foreground">
            Invio va a capo. Per mandare avanti: Comando o Ctrl, più Invio.
          </p>
          <Button
            type="button"
            variant="ghost"
            className={cn(textBtn, "mt-1 px-0")}
            onClick={() => flow.onEdit({ secret: SECRET_EXAMPLE })}
          >
            Usa un esempio lungo
          </Button>
          <FieldError message={messageFor(flow, "secret")} />
        </div>
      );
    case "langs":
      return (
        <div className="flex flex-col gap-6">
          <ChoiceGroup
            name="languages"
            field="langs"
            legend="Lingue"
            multiple
            options={LANGUAGES.map((language) => ({ value: language, label: language }))}
            values={answers.languages}
            invalid={flow.issue?.field === "langs"}
            message={messageFor(flow, "langs")}
            onPick={(value) => flow.onEdit({ languages: toggleItem(answers.languages, value) })}
            layout="stack"
          density="md"
          />
          <ChoiceGroup
            name="availability"
            field="availability"
            legend="Quando ci sei"
            multiple
            options={AVAILABILITY}
            values={answers.availability}
            invalid={flow.issue?.field === "availability"}
            message={messageFor(flow, "availability")}
            onPick={(value) =>
              flow.onEdit({
                availability: toggleItem(answers.availability, value as (typeof answers.availability)[number]),
              })
            }
            layout="stack"
          density="md"
          />
        </div>
      );
    case "price":
      return (
        <div className="flex flex-col gap-5">
          <ChoiceGroup
            name="price"
            field="price"
            options={PRICE_MODES}
            value={answers.priceMode}
            auto={(value) => value === "negotiable"}
            invalid={flow.issue?.field === "price"}
            message={messageFor(flow, "price")}
            onPick={(value, advance) => flow.update({ priceMode: value as Answers["priceMode"] }, advance)}
            layout="stack"
          density="md"
          />
          <TextControl
            id="field-amount"
            label="Quanto, più o meno"
            className="w-36 tabular-nums"
            type="number"
            inputMode="numeric"
            min={1}
            disabled={!answers.priceMode || answers.priceMode === "negotiable"}
            value={answers.priceAmount ?? ""}
            autoComplete="off"
            data-1p-ignore
            data-lpignore="true"
            error={messageFor(flow, "amount")}
            hint={
              answers.priceMode === "negotiable"
                ? "Non serve un numero."
                : "Un numero tondo basta. 45, 80, 120."
            }
            onChange={(event) => {
              const raw = event.target.value;
              flow.onEdit({ priceAmount: raw === "" ? undefined : Number(raw) });
            }}
          />
        </div>
      );
    case "proof":
      return <ProofFields flow={flow} />;
    case "contact":
      return <ContactFields flow={flow} />;
    case "ready":
      return <ReadyBody answers={answers} />;
    case "bye":
      return (
        <p className="text-base leading-normal text-pretty">
          {tripCityName(answers)}
          {answers.days ? `, ${dayCount(answers.days)}` : ""}. Il primo
          tratto resta visibile. Quando vuoi raccontare la città, si ricomincia da lì.
        </p>
      );
    default:
      return null;
  }
}

function StepActions({ flow }: { flow: Onboarding }) {
  if (flow.step === "city") return null;
  if (flow.step === "bridge") {
    return (
      <div className="mt-6">
        <Button type="button" variant="ghost" className={textBtn} onClick={flow.back}>
          Indietro
        </Button>
      </div>
    );
  }
  if (flow.step === "unlock") {
    return (
      <div className="-mx-5 mt-8 border-t border-border bg-background px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {flow.index === flow.steps.length - 1 ? (
          <FinishButtons answers={flow.answers} />
        ) : (
          <Button type="submit" className={primaryBtn}>
            Adesso la tua città
          </Button>
        )}
        <div className="mt-1 flex items-center justify-between">
          <Button type="button" variant="ghost" className={textBtn} onClick={flow.back}>
            Indietro
          </Button>
          {flow.answers.role === "trip" ? <Restart onReset={flow.reset} /> : <span />}
        </div>
      </div>
    );
  }
  if (flow.step === "ready" || flow.step === "bye") {
    return (
      <div className="mt-6">
        <FinishButtons answers={flow.answers} />
        <div className="mt-1 flex items-center justify-between">
          <Button type="button" variant="ghost" className={textBtn} onClick={flow.back}>
            Indietro
          </Button>
          <Restart onReset={flow.reset} />
        </div>
      </div>
    );
  }
  return (
    <Actions
      flow={flow}
      submitLabel={flow.step === "contact" ? (flow.saving ? "Salvo…" : "Conferma") : "Continua"}
      submitDisabled={flow.saving}
      skipLabel={flow.step === "proof" ? "Nel weekend" : "Salta"}
    />
  );
}

function UnlockBody({ flow }: { flow: Onboarding }) {
  const stops = tripStops(flow.answers);
  const interests = INTERESTS.filter((item) => flow.answers.interests.includes(item.value))
    .map((item) => item.label)
    .join(", ");
  return (
    <div className="flex flex-col gap-5">
      <p className="text-base leading-normal text-pretty text-muted-foreground">
        {[tripCityName(flow.answers), dayCount(flow.answers.days)]
          .filter(Boolean)
          .join(" · ")}
        {interests ? `. ${interests}.` : "."}
      </p>
      <ol className="flex flex-col gap-3">
        {stops.map((stop) => (
          <li key={stop.title} className={cn("rounded-2xl px-4 py-3.5", stop.locked ? "bg-muted" : cn("bg-card", raisedShadow))}>
            <p className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              {stop.locked ? "Sulla mappa" : "Aperto"}
            </p>
            <p className="mt-1 text-base leading-snug font-medium text-balance">{stop.title}</p>
            <p className="mt-1 text-sm leading-snug text-pretty text-muted-foreground">{stop.detail}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ProofFields({ flow }: { flow: Onboarding }) {
  const { answers } = flow;
  const showSocial = answers.localType === "creator" || answers.localType === "both";
  const showPrompt = answers.localType !== "creator";
  return (
    <div className="flex flex-col gap-6">
      {showSocial ? (
        <>
          <ChoiceGroup
            name="platform"
            field="platform"
            legend="Piattaforma"
            options={PLATFORMS}
            value={answers.platform}
            invalid={flow.issue?.field === "platform"}
            message={messageFor(flow, "platform")}
            onPick={(value) => flow.onEdit({ platform: value as Answers["platform"] })}
            layout="stack"
          density="md"
          />
          <TextControl
            id="field-url"
            label="Link del profilo"
            type="url"
            inputMode="url"
            autoCapitalize="none"
            autoComplete="url"
            spellCheck={false}
            placeholder="instagram.com/…"
            value={answers.socialUrl}
            error={messageFor(flow, "url")}
            onChange={(event) => flow.onEdit({ socialUrl: event.target.value })}
          />
          <ChoiceGroup
            name="followers"
            field="followers"
            legend="Follower, a fasce"
            options={FOLLOWERS}
            value={answers.followers}
            invalid={flow.issue?.field === "followers"}
            message={messageFor(flow, "followers")}
            onPick={(value) => flow.onEdit({ followers: value as Answers["followers"] })}
            layout="stack"
          density="md"
          />
        </>
      ) : null}
      {showPrompt ? (
        <ChoiceGroup
          name="prompt"
          field="prompt"
          legend={showSocial ? "Oppure registra, con uno spunto" : "Scegli lo spunto"}
          options={PROMPTS}
          value={answers.prompt}
          invalid={flow.issue?.field === "prompt"}
          message={messageFor(flow, "prompt")}
          onPick={(value) => flow.onEdit({ prompt: value })}
          layout="stack"
          density="md"
        />
      ) : null}
      <div className="has-[:focus-visible]:rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foreground">
        <input
          id="field-video"
          className="sr-only focus-visible:outline-none"
          type="file"
          accept="video/*"
          capture={answers.localType === "local" ? "environment" : undefined}
          onChange={(event) => {
            const file = event.target.files?.[0];
            flow.onEdit({ videoName: file ? file.name : "" });
          }}
        />
        <Label
          htmlFor="field-video"
          className={cn(buttonVariants({ variant: "outline" }), secondaryBtn, "cursor-pointer")}
        >
          {answers.videoName ? "Cambia video" : answers.localType === "local" ? "Registra o scegli un video" : "Importa un video"}
        </Label>
        {answers.videoName ? (
          <p className="mt-2 text-sm leading-snug break-all text-muted-foreground">{answers.videoName}</p>
        ) : (
          <p className="mt-2 text-sm leading-snug text-pretty text-muted-foreground">
            Trenta secondi bastano. Sul telefono si apre la camera; qui, un file.
          </p>
        )}
      </div>
    </div>
  );
}

function ContactFields({ flow }: { flow: Onboarding }) {
  const { answers } = flow;
  return (
    <div className="flex flex-col gap-5">
      <TextControl
        id="field-name"
        label="Nome"
        name="name"
        autoComplete="name"
        autoCapitalize="words"
        spellCheck={false}
        value={answers.name}
        error={messageFor(flow, "name")}
        onChange={(event) => flow.onEdit({ name: event.target.value })}
      />
      <ChoiceGroup
        name="channel"
        field="channel"
        options={[
          { value: "email", label: "Email" },
          { value: "whatsapp", label: "WhatsApp" },
        ]}
        value={answers.channel}
        onPick={(value) =>
          flow.onEdit({
            channel: value as Answers["channel"],
            contact: "",
          })
        }
        layout="stack"
          density="md"
      />
      <TextControl
        id="field-contact"
        label={answers.channel === "email" ? "Email" : "WhatsApp"}
        type={answers.channel === "email" ? "email" : "tel"}
        inputMode={answers.channel === "email" ? "email" : "tel"}
        autoComplete={answers.channel === "email" ? "email" : "tel"}
        autoCapitalize="none"
        spellCheck={false}
        name={answers.channel === "email" ? "email" : "tel"}
        value={answers.contact}
        error={messageFor(flow, "contact")}
        onChange={(event) => flow.onEdit({ contact: event.target.value })}
      />
      <div id="field-consent">
        <div className="flex min-h-11 items-start gap-3">
          <Checkbox
            id="field-consent-check"
            className="mt-0.5 size-5"
            checked={answers.consent}
            onCheckedChange={(checked) => flow.onEdit({ consent: checked === true })}
            aria-invalid={flow.issue?.field === "consent" || undefined}
            aria-describedby={flow.issue?.field === "consent" ? "onboarding-error" : undefined}
          />
          <Label htmlFor="field-consent-check" className="text-base leading-normal font-normal text-pretty">
            Potete scrivermi su questo contatto durante il weekend per costruire il profilo insieme.
          </Label>
        </div>
        <FieldError message={messageFor(flow, "consent")} />
      </div>
    </div>
  );
}

function ReadyBody({ answers }: { answers: Answers }) {
  const offers = OFFERS.filter((item) => answers.offers.includes(item.value))
    .map((item) => item.label)
    .join(", ");
  return (
    <div className="flex flex-col gap-4">
      <p className="text-2xl leading-snug font-semibold tracking-[-0.01em] text-balance break-words">{answers.name}</p>
      <p className="text-base leading-normal text-pretty">
        {CITY}
        {answers.area.trim() ? `, ${answers.area.trim()}` : ""}. {offers}
      </p>
      {answers.secret.trim() ? (
        <blockquote className="text-base leading-normal text-pretty">«{answers.secret.trim()}»</blockquote>
      ) : null}
      <p className="text-base leading-normal break-all">Ti scriviamo a {answers.contact.trim()}.</p>
      {answers.role === "both" ? (
        <p className="text-sm leading-snug text-pretty text-muted-foreground">
          Il viaggio a {CITY} resta nel percorso. Questa è la parte da local.
        </p>
      ) : null}
    </div>
  );
}

function Stepper({
  value,
  min,
  max,
  onStep,
}: {
  value: number;
  min: number;
  max: number;
  onStep: (delta: number) => void;
}) {
  return (
    <div className={cn("mt-4 flex items-center justify-between gap-3 rounded-2xl bg-card px-2 py-2", raisedShadow)}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="onb-press size-11 rounded-full text-xl"
        aria-label="Una persona in meno"
        disabled={value <= min}
        onClick={() => onStep(-1)}
      >
        −
      </Button>
      <p aria-live="polite" className="min-w-[8rem] text-center text-base tabular-nums">
        <span className="inline-block min-w-[1.5rem] text-center font-medium">{value}</span>{" "}
        <span className="text-muted-foreground">{value === 1 ? "persona" : "persone"}</span>
      </p>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="onb-press size-11 rounded-full text-xl"
        aria-label="Una persona in più"
        disabled={value >= max}
        onClick={() => onStep(1)}
      >
        +
      </Button>
    </div>
  );
}
