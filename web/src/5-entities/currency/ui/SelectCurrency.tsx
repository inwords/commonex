import {Autocomplete, TextField} from '@mui/material';
import {observer} from 'mobx-react-lite';
import {useEffect, useState} from 'react';
import {useController} from 'react-hook-form';
import {getCurrenciesWithRates} from '@/5-entities/currency/services/api';
import {currencyStore} from '@/5-entities/currency/stores/currency-store';
import {languageStore} from '@/6-shared/i18n/languageStore';
import {useContent} from '@/6-shared/i18n/useContent';

interface Props {
  disabled?: boolean;
}

type CurrencyOption = (typeof currencyStore.currenciesOptions)[number];

const SEARCH_DELAY_MS = 300;

export const SelectCurrency = observer(({disabled = false}: Props) => {
  const {Currency: content} = useContent();
  const {field, fieldState} = useController<{currencyId: string}>({name: 'currencyId', defaultValue: ''});
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<{query: string; options: CurrencyOption[]; failed?: boolean}>();
  const [lastSelection, setLastSelection] = useState<CurrencyOption | null>(null);
  const catalog = currencyStore.currenciesOptions;
  const currentSearch = search?.query === query ? search : undefined;
  const options = query ? (currentSearch?.options ?? []) : catalog;
  const selected = catalog.find(({id}) => id === field.value) ?? (lastSelection?.id === field.value ? lastSelection : null);
  const currencyNames = new Intl.DisplayNames(languageStore.language, {type: 'currency', fallback: 'none'});

  useEffect(() => {
    if (!query || disabled) {
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      try {
        const {currencies} = await getCurrenciesWithRates(query, controller.signal);
        if (!controller.signal.aborted) {
          setSearch({query, options: currencies.map(({id, code}) => ({id, label: code}))});
        }
      } catch {
        if (!controller.signal.aborted) {
          setSearch({query, options: [], failed: true});
        }
      }
    }, SEARCH_DELAY_MS);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query, disabled]);

  return (
    <Autocomplete
      disabled={disabled}
      options={selected && !options.some(({id}) => id === selected.id) ? [...options, selected] : options}
      filterOptions={() => options}
      value={selected}
      isOptionEqualToValue={(option, value) => option.id === value.id}
      getOptionLabel={({label}) => {
        const name = currencyNames.of(label);
        return name ? `${label} — ${name}` : label;
      }}
      loading={Boolean(query && !currentSearch)}
      loadingText={content.searching}
      noOptionsText={currentSearch?.failed ? content.searchError : content.noResults}
      onInputChange={(_, input, reason) => {
        const nextQuery = reason === 'input' ? input.trim() : '';
        if (nextQuery !== query) {
          setSearch(undefined);
          setQuery(nextQuery);
        }
      }}
      onChange={(_, option) => {
        setLastSelection(option);
        field.onChange(option?.id ?? '');
      }}
      onBlur={field.onBlur}
      renderInput={(params) => (
        <TextField
          {...params}
          label={content.label}
          name={field.name}
          inputRef={field.ref}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
        />
      )}
    />
  );
});
