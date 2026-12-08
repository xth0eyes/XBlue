import { join } from "path";
import { existsSync, mkdirSync, readdirSync } from "fs";

export class S3Class {
    public main_path: string = join(__dirname, ".s3");

    constructor(){
        if (!existsSync(this.main_path)){
            mkdirSync(this.main_path, { recursive: true });
        }
    }

    get files(): string[] {
        return readdirSync(this.main_path);
    }
}

export const s3 = new S3Class();