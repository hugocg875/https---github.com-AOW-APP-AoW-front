import { Box, SimpleGrid, AspectRatio } from '@chakra-ui/react';
import { CameraStream } from '../../../../cameras/CameraStream';

export const DataCameraPatientProfile = ({ cameraId, cameras }) => {
	const cameraList = cameras && cameras.length > 0 ? cameras : (cameraId ? [{ cameraId }] : []);

	return (
		<Box w={'100%'} h={{ base: '100%', xl: '452px' }} overflowY="auto">
			<SimpleGrid columns={cameraList.length > 1 ? { base: 1, md: 2 } : 1} spacing={4}>
				{cameraList.map(cam => (
					<AspectRatio key={cam.cameraId} ratio={16 / 9} w="100%">
						<Box position="relative" w="100%" h="100%">
							<CameraStream id={cam.cameraId} />
						</Box>
					</AspectRatio>
				))}
			</SimpleGrid>
		</Box>
	);
};
