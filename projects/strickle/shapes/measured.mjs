// The real bell, as measured by Perrin, Charnley and DePont (Journal of Sound and Vibration 90, 1983).
// Frequencies in Hz, sorted by n, the number of waves round the rim. Within one n they go up.
import { Voice } from '../page.mjs';

export const MEASURED = {
  2: [292.72, 585.92, 1559.8, 2485.7, 2540.3, 3233.5],
  3: [692.94, 882.53, 1525.6, 2550.4, 3403.5, 3607.1],
  4: [1172, 1472.8, 1948.9, 2832.5, 3867, 4368],
  5: [1764.3, 2146.8, 2617.8, 3376.8, 4269],
  6: [2441.2, 2921.6, 3433.4, 4126.8, 5076],
  7: [3183.1, 3797.6, 4340],
  8: [3982, 4765.3],
  9: [4813.5], 10: [5676], 11: [6559], 12: [7448],
};
export const FIVE = [292.72, 585.92, 692.94, 882.53, 1172]; // hum, prime, tierce, quint, nominal: the ones a founder tunes
export const DIAMETER = 0.702, HEIGHT = 0.566, WEIGHT = 214; // metres and kilograms

const bronze = Voice.MATERIALS.bronze;
export const NU = bronze.nu, RHO = bronze.rho;
export const HZ = Math.sqrt(bronze.E / RHO) / (2 * Math.PI * DIAMETER); // the solver works in units of the mouth: this turns its ω into Hz
