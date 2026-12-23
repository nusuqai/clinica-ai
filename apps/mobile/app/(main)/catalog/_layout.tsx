import { Stack } from 'expo-router';
import MainScreenOptions, {
  createScreenOptions,
} from '@/components/shared/layout/MainScreenOptions';

export default function CatalogLayout() {
  return (
    <Stack screenOptions={MainScreenOptions}>
      <Stack.Screen name="index" options={createScreenOptions({ title: 'NAV_SERVICES' })} />
      <Stack.Screen
        name="categories"
        options={createScreenOptions({ title: 'CATALOG_CATEGORIES' })}
      />
      <Stack.Screen
        name="templates"
        options={createScreenOptions({ title: 'CATALOG_TEMPLATES_TITLE' })}
      />
      <Stack.Screen
        name="services/new"
        options={createScreenOptions({ title: 'CATALOG_ADD_SERVICE' })}
      />
      <Stack.Screen
        name="services/[id]/edit"
        options={createScreenOptions({ title: 'CATALOG_EDIT_SERVICE' })}
      />
      <Stack.Screen name="packages/new" options={createScreenOptions({ title: 'PKG_ADD' })} />
      <Stack.Screen
        name="packages/[id]/edit"
        options={createScreenOptions({ title: 'PKG_EDIT' })}
      />
      <Stack.Screen name="offers/new" options={createScreenOptions({ title: 'OFFER_ADD' })} />
      <Stack.Screen
        name="offers/[id]/edit"
        options={createScreenOptions({ title: 'OFFER_EDIT' })}
      />
    </Stack>
  );
}
