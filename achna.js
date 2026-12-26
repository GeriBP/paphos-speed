// The shape of the circuit, in metres from its middle: x to the east, z to the south. Traced from the satellite picture of the real circuit near Larnaca, at full size (1.98 km, 11 turns). This file holds only measurements; circuit.js builds and times it.
export const NAME = 'Achna Speedway';
// where it stands on the map of Paphos and how far it is turned (radians, clockwise from above)
export const SITE = { x: -1336, z: 1057, turn: 192 * Math.PI / 180 };
export const WIDTH = 11;
// the middle of the track, in driving direction. The first point is the start and finish line
export const LINE = [[99.4, -144.5], [99.4, -167], [102.2, -189.5], [107.9, -209.2], [117.4, -225], [131.5, -233.4], [148.4, -236.3], [165.3, -232.3], [178.2, -221.6], [185.6, -206.4], [183.9, -188.4], [174.3, -168.7], [159.7, -149], [149.5, -132.1], [140, -107.9], [130.4, -81.4], [120.2, -57.2], [107.9, -38.6], [89.3, -25.1], [66.7, -14.9], [45.9, -11], [24.5, -18.9], [-3.7, -38.6], [-31.8, -58.9], [-57.2, -75.2], [-76.9, -81.4], [-94.9, -74.6], [-106.2, -58.3], [-107.9, -37.5], [-98.3, -21.7], [-74.1, -9.3], [-43.1, 2], [-17.7, 12.1], [0.3, 24.5], [10.4, 40.3], [17.7, 58.3], [27.3, 86.4], [37.5, 113.5], [48.2, 136], [66.7, 152.9], [92.1, 160.8], [125.9, 160.8], [151.2, 164.2], [167, 177.7], [170.9, 198], [164.2, 219.4], [148.4, 232.9], [128.7, 236.3], [106.2, 228.9], [75.2, 210.4], [31.8, 180.5], [-9.3, 151.2], [-48.7, 123.1], [-82.5, 94.9], [-116.3, 65.6], [-150.1, 35.8], [-173.7, 14.4], [-185.6, -2], [-182.8, -17.2], [-167, -34.1], [-152.9, -48.7], [-147.8, -65.6], [-154.6, -82.5], [-169.8, -98.3], [-179.9, -110.7], [-179.4, -124.7], [-164.2, -133.2], [-138.8, -136], [-105, -134.3], [-76.9, -128.7], [-48.7, -119.1], [-23.4, -105], [2, -91], [27.3, -78.6], [52.7, -75.7], [72.4, -81.4], [86.4, -94.9], [93.2, -110.7], [97.7, -127.6]];
// where the second and third sector begin, as a part of the lap
export const SECTORS = [.295, .765];
// the way there: the lanes from the small roundabout at the harbour (points of the street map), then a new road from their last point to the edge of the track
export const LANES = [[-880.5, 1114.7], [-921.8, 1113.7], [-957.2, 1127.6], [-1057.7, 1112.9], [-1073.4, 1137.1], [-1097.4, 1180.7]];
export const ACCESS = [[-1121, 1204], [-1146, 1248], [-1186, 1267], [-1290, 1272], [-1384, 1279], [-1412, 1254], [-1436, 1220], [-1466.5, 1210]];
