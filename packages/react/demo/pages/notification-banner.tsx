import { NhswButton, NhswNotificationBanner } from '@dhcw/design-system-react';
import { useState } from 'react';

export default function NotificationBannerPage() {
  const [saved, setSaved] = useState(false);
  return (
    <>
      <NhswNotificationBanner>This service is closed on 1 January.</NhswNotificationBanner>
      {saved && <NhswNotificationBanner success titleId="saved-title">Your details are saved.</NhswNotificationBanner>}
      <NhswButton onClick={() => setSaved(true)}>Save your details</NhswButton>
    </>
  );
}
