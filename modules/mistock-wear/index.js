// Módulo nativo local. Devuelve null en iOS, web o Expo Go (sin código nativo),
// así la app sigue funcionando y simplemente no sincroniza el reloj.
import { requireOptionalNativeModule } from 'expo';

export default requireOptionalNativeModule('MiStockWear');
