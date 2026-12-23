import type {BioGiftKind} from '../game/types';

interface Props {
  kind: BioGiftKind;
  collected?: boolean;
  size?: number;
}

export function BioGiftIcon({kind, collected = true, size = 20}: Props) {
  const opacity = collected ? 1 : 0.35;
  const stroke = '#2A1123';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      style={{opacity}}
      className="shrink-0"
      aria-hidden="true"
    >
      {kind === 'calcium' && (
        <>
          <path
            d="M8 6C6 6 5 8 5 11C5 15 6.5 23 9.5 23C11 23 11.8 19 14 19C16.2 19 17 23 18.5 23C21.5 23 23 15 23 11C23 8 22 6 20 6C17.5 6 16 7.5 14 7.5C12 7.5 10.5 6 8 6Z"
            fill={collected ? '#FFF8EE' : '#D5C3BB'}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="10.5" cy="11" r="1.8" fill="#FFFFFF" />
        </>
      )}

      {kind === 'fluoride' && (
        <>
          <path
            d="M14 4L22 8V14.5C22 19 18.5 22.8 14 24.5C9.5 22.8 6 19 6 14.5V8L14 4Z"
            fill={collected ? '#7CF2D4' : '#B5ADA9'}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M11 13.5L13.2 16L17.5 11" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {kind === 'atp' && (
        <>
          <rect
            x="6"
            y="6"
            width="16"
            height="17"
            rx="4"
            fill={collected ? '#FFD147' : '#CBB2A8'}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <rect x="11" y="3" width="6" height="3.5" rx="1.5" fill={collected ? '#FFF4B8' : '#CBB2A8'} stroke={stroke} strokeWidth="2" />
          <path d="M15 9.5L10.5 15H14L13 19.5L17.5 14H14L15 9.5Z" fill={stroke} />
        </>
      )}

      {kind === 'amylase' && (
        <>
          <circle
            cx="14"
            cy="14"
            r="9.5"
            fill={collected ? '#FF9F43' : '#CBB2A8'}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <path d="M14 14L22.5 10A9.5 9.5 0 0 1 22.5 18Z" fill="#FFF4EC" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="9.5" r="1.8" fill={stroke} />
        </>
      )}

      {kind === 'glucose' && (
        <>
          <polygon
            points="14,3 23,8.2 23,19.8 14,25 5,19.8 5,8.2"
            fill={collected ? '#52D1FF' : '#CBB2A8'}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="14" r="3.2" fill="#FFFFFF" stroke={stroke} strokeWidth="1.6" />
        </>
      )}

      {kind === 'water' && (
        <>
          <path
            d="M14 4C14 4 6.5 12 6.5 17C6.5 21.1 9.9 24.5 14 24.5C18.1 24.5 21.5 21.1 21.5 17C21.5 12 14 4 14 4Z"
            fill={collected ? '#38BDF8' : '#B5C2C8'}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M10.5 16.5C10.5 14.5 12 12 13 10.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {kind === 'antibody' && (
        <>
          <path
            d="M14 23V14M14 14L7 7M14 14L21 7"
            stroke={stroke}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M14 23V14M14 14L7 7M14 14L21 7"
            stroke={collected ? '#4DD0C4' : '#CBB2A8'}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      )}

      {kind === 'vitamin_c' && (
        <>
          <circle
            cx="14"
            cy="14"
            r="9.5"
            fill={collected ? '#FF9F43' : '#CBB2A8'}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <circle cx="14" cy="14" r="6" fill={collected ? '#FFF1B8' : '#E2D0C8'} />
          <path d="M14 8V20M8 14H20" stroke={collected ? '#FF9F43' : '#CBB2A8'} strokeWidth="2" />
        </>
      )}

      {kind === 'oxygen' && (
        <>
          <circle
            cx="9.5"
            cy="14"
            r="6.2"
            fill={collected ? '#FF758F' : '#CBB2A8'}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <circle
            cx="18.5"
            cy="14"
            r="6.2"
            fill={collected ? '#FFA3B5' : '#CBB2A8'}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <circle cx="7.6" cy="11.8" r="1.6" fill="#FFFFFF" />
          <circle cx="16.6" cy="11.8" r="1.6" fill="#FFFFFF" />
        </>
      )}

      {kind === 'lysozyme' && (
        <>
          <path
            d="M14 4C14 4 21.5 11.2 21.5 16.5C21.5 21 18.2 24 14 24C9.8 24 6.5 21 6.5 16.5C6.5 11.2 14 4 14 4Z"
            fill={collected ? '#7CF2D4' : '#B5C2C8'}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M14 12V20M10 16H18" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}

      {kind === 'lingual_lipase' && (
        <>
          <path
            d="M18.5 6.5A9.5 9.5 0 1 0 18.5 21.5A7.2 7.2 0 1 1 18.5 6.5Z"
            fill={collected ? '#FBBF24' : '#CBB2A8'}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="10.5" cy="10.5" r="1.8" fill="#FFF7D6" />
        </>
      )}

      {kind === 'proline' && (
        <>
          <polygon
            points="14,3.5 22,11.5 14,24.5 6,11.5"
            fill={collected ? '#A78BFA' : '#CBB2A8'}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="11" r="2.2" fill="#F3E8FF" />
        </>
      )}

      {(kind === 'mucin' || kind === 'saliva_drop') && (
        <>
          <path
            d="M14 4C14 4 6.5 12 6.5 17C6.5 21.1 9.9 24.5 14 24.5C18.1 24.5 21.5 21.1 21.5 17C21.5 12 14 4 14 4Z"
            fill={collected ? (kind === 'mucin' ? '#6EE7E0' : '#38BDF8') : '#B5C2C8'}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="11.2" cy="16.5" r="2.1" fill="#FFFFFF" />
        </>
      )}

      {(kind === 'collagen' || kind === 'myosin' || kind === 'fiber') && (
        <>
          <path
            d="M6 21Q14 14 22 7"
            stroke={stroke}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M6 21Q14 14 22 7"
            stroke={
              collected
                ? kind === 'fiber'
                  ? '#4ADE80'
                  : kind === 'myosin'
                  ? '#FB7185'
                  : '#F9A8D4'
                : '#CBB2A8'
            }
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <circle cx="14" cy="14" r="3.4" fill="#FFFFFF" stroke={stroke} strokeWidth="2" />
        </>
      )}

      {(kind === 'glycogen' ||
        kind === 'potassium' ||
        kind === 'bicarbonate' ||
        kind === 'magnesium' ||
        kind === 'enzyme_lipase' ||
        kind === 'starch' ||
        kind === 'protein') && (
        <>
          <polygon
            points="14,3.5 22.5,8.5 22.5,19.5 14,24.5 5.5,19.5 5.5,8.5"
            fill={
              collected
                ? kind === 'glycogen'
                  ? '#FBBF24'
                  : kind === 'potassium'
                  ? '#A78BFA'
                  : kind === 'bicarbonate'
                  ? '#E0F2FE'
                  : kind === 'magnesium'
                  ? '#34D399'
                  : kind === 'enzyme_lipase'
                  ? '#FDBA74'
                  : kind === 'starch'
                  ? '#FCD34D'
                  : '#F472B6'
                : '#CBB2A8'
            }
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.6" fill="#FFFFFF" opacity="0.9" />
        </>
      )}

      {(kind === 'hydrochloric' || kind === 'pepsin') && (
        <>
          <rect
            x="7"
            y="9"
            width="14"
            height="15"
            rx="5"
            fill={collected ? (kind === 'hydrochloric' ? '#A3E635' : '#4ADE80') : '#CBB2A8'}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <rect
            x="10.5"
            y="4"
            width="7"
            height="5"
            rx="2"
            fill={collected ? '#FEF9C3' : '#CBB2A8'}
            stroke={stroke}
            strokeWidth="2"
          />
          <circle cx="12" cy="15" r="2.2" fill="#FFFFFF" opacity="0.9" />
        </>
      )}

      {(kind === 'mucus_coat' || kind === 'probiotic') && (
        <>
          <circle
            cx="14"
            cy="14"
            r="9.2"
            fill={collected ? (kind === 'mucus_coat' ? '#2DD4BF' : '#34D399') : '#CBB2A8'}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <circle cx="11" cy="10.5" r="2.4" fill="#FFFFFF" opacity="0.9" />
          <circle cx="12" cy="15.5" r="1.4" fill={stroke} />
          <circle cx="17" cy="15.5" r="1.4" fill={stroke} />
        </>
      )}

      {(kind === 'zinc' ||
        kind === 'vitamin_b12' ||
        kind === 'gastrin' ||
        kind === 'iron_ion' ||
        kind === 'folate' ||
        kind === 'electrolyte') && (
        <>
          <polygon
            points="14,3.5 22.5,8.5 22.5,19.5 14,24.5 5.5,19.5 5.5,8.5"
            fill={
              collected
                ? kind === 'zinc'
                  ? '#93C5FD'
                  : kind === 'vitamin_b12'
                  ? '#F472B6'
                  : kind === 'gastrin'
                  ? '#FBBF24'
                  : kind === 'iron_ion'
                  ? '#FB923C'
                  : kind === 'folate'
                  ? '#C084FC'
                  : '#38BDF8'
                : '#CBB2A8'
            }
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.6" fill="#FFFFFF" opacity="0.9" />
        </>
      )}
    </svg>
  );
}
