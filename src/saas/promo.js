// The Studio promotion is permanent. The pages and checkout use the same
// prices; no countdown or account-specific state is needed.
import { PROMO } from "../../shared/saas-config.js";

export const usePromo = () => ({ active: true, prices: PROMO.prices });
