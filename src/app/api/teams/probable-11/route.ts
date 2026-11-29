import { NextRequest, NextResponse } from 'next/server';
import {
  CANONICAL_PROBABLE_11,
  getCanonicalProbable11,
  resolveTeamIdForProbable11,
} from '@/lib/canonicalProbable11';

// In-memory cache for local development
const memoryCache: Record<string, any> = {};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const teamIdParam = searchParams.get('teamId');

    if (teamIdParam) {
      const resolved = resolveTeamIdForProbable11(teamIdParam);
      const data = memoryCache[resolved] || getCanonicalProbable11(resolved);
      return NextResponse.json(data);
    }

    // Return all teams
    const all: Record<string, any> = {};
    for (const id of Object.keys(CANONICAL_PROBABLE_11)) {
      all[id] = memoryCache[id] || CANONICAL_PROBABLE_11[id];
    }
    return NextResponse.json(all);
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to retrieve probable 11' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.teamId || !Array.isArray(body.playerIds)) {
      return NextResponse.json(
        { error: 'teamId and playerIds array required' },
        { status: 400 }
      );
    }

    const resolved = resolveTeamIdForProbable11(body.teamId);
    const canonical = getCanonicalProbable11(resolved);

    const saved = {
      teamId: resolved,
      shortName: body.shortName || canonical.shortName,
      teamName: body.teamName || canonical.teamName,
      playerIds: body.playerIds,
      impactPlayerId: body.impactPlayerId || canonical.impactPlayerId,
      tacticalNotes: body.tacticalNotes || canonical.tacticalNotes,
      updatedAt: new Date().toISOString(),
      updatedBy: body.updatedBy || 'admin',
    };

    memoryCache[resolved] = saved;

    return NextResponse.json({
      success: true,
      message: 'Probable 11 updated successfully',
      data: saved,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to save probable 11' },
      { status: 500 }
    );
  }
}
