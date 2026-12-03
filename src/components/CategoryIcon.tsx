import Image from "next/image";

export function ExpenseIcon({ size = 38 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 bg-accent [mask:url('/images/wallet.png')_center/contain_no-repeat]"
      style={{ width: size, height: size }}
    />
  );
}

/** The single icon every group uses (a glowing purple group). */
export function GroupIcon({ size = 56 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-black ring-1 ring-accent-strong/30"
      style={{ width: size, height: size }}
    >
      <Image
        alt=""
        className="scale-[0.92] contrast-125"
        height={size}
        src="/images/group-icon.png"
        style={{ width: size, height: size }}
        unoptimized
        width={size}
      />
    </span>
  );
}

export function SettleIcon({ size = 38 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 bg-accent [mask:url('/images/settlement.png')_center/contain_no-repeat]"
      style={{ width: size, height: size }}
    />
  );
}
