import { memo } from 'react';

import SidebarWithHeader from './sidebarWithHeader/SidebarWithHeader';
import { useIncomingVideoCall } from '../../hooks/useIncomingVideoCall';
import { IncomingCallModal } from '../modals/IncomingCallModal';

// eslint-disable-next-line react/display-name
export const LayoutMenu = memo(({ children }) => {
	const { incomingCall, acceptCall, declineCall } = useIncomingVideoCall();

	return (
		<>
			<SidebarWithHeader>{children}</SidebarWithHeader>
			<IncomingCallModal
				isOpen={!!incomingCall}
				callData={incomingCall}
				onAccept={acceptCall}
				onDecline={declineCall}
			/>
		</>
	);
});
