import { NextResponse } from "next/server";
import { generatorModels } from "@/lib/models";

export async function GET() {
  return NextResponse.json(generatorModels);
}
