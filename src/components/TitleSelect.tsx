import { useEffect, useState } from 'react';
import { HONORIFIC_TITLES } from '../data/presets';
import { useI18n } from '../lib/i18n';
import { Select } from './Select';

const CUSTOM_VALUE = '\u0000custom-title';

interface TitleSelectProps {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  focusCustomOnMount?: boolean;
}

export function TitleSelect({ value, onChange, ariaLabel, size = 'md', focusCustomOnMount = true }: TitleSelectProps) {
  const { t } = useI18n();
  const [focusCustom, setFocusCustom] = useState(focusCustomOnMount);
  const [customMode, setCustomMode] = useState(
    () => Boolean(value) && !HONORIFIC_TITLES.includes(value),
  );

  useEffect(() => {
    if (value && !HONORIFIC_TITLES.includes(value)) setCustomMode(true);
    else if (value && HONORIFIC_TITLES.includes(value)) setCustomMode(false);
  }, [value]);

  const options = [
    { value: '', label: t('No title') },
    ...HONORIFIC_TITLES.map((title) => ({ value: title, label: title })),
    { value: CUSTOM_VALUE, label: t('Custom…') },
  ];

  return (
    <div className="title-select">
      <Select
        value={customMode ? CUSTOM_VALUE : value}
        options={options}
        size={size}
        ariaLabel={ariaLabel}
        onChange={(next) => {
          if (next === CUSTOM_VALUE) {
            setCustomMode(true);
            setFocusCustom(true);
            return;
          }
          setCustomMode(false);
          onChange(next);
        }}
      />
      {customMode ? (
        <input
          className="input title-select__custom"
          value={value}
          maxLength={80}
          lang="km"
          aria-label={t('Custom title')}
          placeholder={t('Enter a custom title')}
          onChange={(event) => onChange(event.target.value)}
          autoFocus={focusCustom}
        />
      ) : null}
    </div>
  );
}
