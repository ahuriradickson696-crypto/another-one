import React from 'react';

interface NcheBadgeProps {
  status?: 'NCHE' | 'Pending NCHE';
  compact?: boolean;
}

export function NcheBadge({ status = 'NCHE', compact = false }: NcheBadgeProps) {
  const isAccredited = status === 'NCHE';

  return (
    <span
      title={
        isAccredited
          ? 'Accredited by the National Council for Higher Education (NCHE)'
          : 'Accreditation status under NCHE review'
      }
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: compact ? '5px' : '7px',
        padding: compact ? '3px 8px' : '5px 11px',
        borderRadius: '999px',
        fontSize: compact ? '11px' : '12px',
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: '0.01em',
        backgroundColor: isAccredited ? '#f3eefb' : '#fff8eb',
        color: isAccredited ? '#421669' : '#8a5300',
        border: `1px solid ${isAccredited ? 'rgba(66, 22, 105, 0.22)' : 'rgba(138, 83, 0, 0.25)'}`,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: compact ? '6px' : '7px',
          height: compact ? '6px' : '7px',
          borderRadius: '50%',
          backgroundColor: isAccredited ? '#16a34a' : '#d97706',
          flexShrink: 0,
        }}
      />
      <span>{isAccredited ? 'NCHE Accredited' : 'Pending NCHE'}</span>
    </span>
  );
}
