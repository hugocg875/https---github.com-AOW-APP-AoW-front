import { Stack } from '@chakra-ui/react';
import { CameraStream } from '../../../../cameras/CameraStream';

export const DataCameraPatientProfile = ({ cameraId, cameras }) => {
	const cameraList = cameras && cameras.length > 0 ? cameras : (cameraId ? [{ cameraId }] : []);

	return (
		<Stack w={'100%'} h={{ base: '100%', xl: '452px' }} overflowY="auto" spacing={4}>
			{cameraList.map(cam => (
				<Stack key={cam.cameraId} w="100%" h="100%" minH="300px">
					<CameraStream id={cam.cameraId} />
				</Stack>
			))}
		</Stack>
	);
};
