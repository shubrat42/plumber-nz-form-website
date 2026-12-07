import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 16, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function CheckIcon({ size = 14, ...props }: IconProps) {
  return (
    <Icon size={size} {...props}>
      <path
        d="m5 12.5 4.2 4L19 6.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

export function ArrowRightIcon({ size = 16, ...props }: IconProps) {
  return (
    <Icon size={size} {...props}>
      <path
        d="M4 12h15m0 0-5.5-5.5M19 12l-5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

export function ShieldIcon({ size = 16, ...props }: IconProps) {
  return (
    <Icon size={size} {...props}>
      <path
        d="M12 3.5 5.5 6v5.2c0 4.2 2.7 7.5 6.5 9.3 3.8-1.8 6.5-5.1 6.5-9.3V6L12 3.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="m9.2 12 1.9 1.9 3.7-3.9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

export function ClockIcon({ size = 16, ...props }: IconProps) {
  return (
    <Icon size={size} {...props}>
      <circle cx="12" cy="12" r="8.3" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M12 7.7V12l3 1.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

export function UploadIcon({ size = 20, ...props }: IconProps) {
  return (
    <Icon size={size} {...props}>
      <path
        d="M12 16V5.8m0 0L8.2 9.6M12 5.8l3.8 3.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.8 15.5v2.1a2.4 2.4 0 0 0 2.4 2.4h9.6a2.4 2.4 0 0 0 2.4-2.4v-2.1"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </Icon>
  );
}

export function FileIcon({ size = 16, ...props }: IconProps) {
  return (
    <Icon size={size} {...props}>
      <path
        d="M13.5 3.5H7.2A2.2 2.2 0 0 0 5 5.7v12.6a2.2 2.2 0 0 0 2.2 2.2h9.6a2.2 2.2 0 0 0 2.2-2.2V9.2l-5.5-5.7Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M13.2 3.8v5.2h5.4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

export function XIcon({ size = 14, ...props }: IconProps) {
  return (
    <Icon size={size} {...props}>
      <path
        d="m6.5 6.5 11 11m0-11-11 11"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </Icon>
  );
}

export function TrashIcon({ size = 14, ...props }: IconProps) {
  return (
    <Icon size={size} {...props}>
      <path
        d="M4.8 6.8h14.4M9.4 6.8V4.9h5.2v1.9m-7.8 0 .8 12.1a1.9 1.9 0 0 0 1.9 1.8h5a1.9 1.9 0 0 0 1.9-1.8l.8-12.1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

export function PhoneIcon({ size = 14, ...props }: IconProps) {
  return (
    <Icon size={size} {...props}>
      <path
        d="M7.2 4.2H5.6A1.6 1.6 0 0 0 4 6c.4 7.7 6.3 13.6 14 14a1.6 1.6 0 0 0 1.8-1.6v-1.6l-3.8-1.5-1.7 1.7a12.5 12.5 0 0 1-4.8-4.8l1.7-1.7-1.5-3.8Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

export function MailIcon({ size = 14, ...props }: IconProps) {
  return (
    <Icon size={size} {...props}>
      <rect
        x="3.5"
        y="5.5"
        width="17"
        height="13"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="m4.5 7 7.5 5.5L19.5 7"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

export function AlertIcon({ size = 16, ...props }: IconProps) {
  return (
    <Icon size={size} {...props}>
      <circle cx="12" cy="12" r="8.4" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M12 7.8v4.8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="12" cy="16.2" r="1" fill="currentColor" />
    </Icon>
  );
}

export function CheckCircleIcon({ size = 22, ...props }: IconProps) {
  return (
    <Icon size={size} {...props}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="m7.8 12.2 2.8 2.8 5.6-5.9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

export function LoaderIcon({ size = 14, ...props }: IconProps) {
  return (
    <Icon size={size} className="animate-spin" {...props}>
      <path
        d="M12 3.8a8.2 8.2 0 1 0 8.2 8.2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Icon>
  );
}

export function DropletIcon({ size = 20, ...props }: IconProps) {
  return (
    <Icon size={size} {...props}>
      <path
        d="M12 3.4c3.2 3.8 5.7 6.7 5.7 9.9a5.7 5.7 0 1 1-11.4 0c0-3.2 2.5-6.1 5.7-9.9Z"
        fill="currentColor"
      />
      <path
        d="M9.3 13.5a2.8 2.8 0 0 0 2.8 2.8"
        stroke="#22c4de"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </Icon>
  );
}
