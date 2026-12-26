import { Controller } from "@nestjs/common";
import { RequirePermission } from "../auth/access.decorators";
import { NumberRoutes } from "./number-routes";

/** The clinic's own numbers. */
@Controller("whatsapp/numbers")
@RequirePermission("whatsapp")
export class NumbersController extends NumberRoutes {}
