'use client';

import React from 'react';
import { ThumbsUp, ThumbsDown, User, CheckCircle, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { CommitteeVote } from '@/types';

interface VotingResultsProps {
  votes: CommitteeVote[];
  totalCommittee: number;
  showDetails?: boolean;
}

export function VotingResults({ votes, totalCommittee, showDetails = true }: VotingResultsProps) {
  const approveVotes = votes.filter((v) => v.vote === 'approve').length;
  const rejectVotes = votes.filter((v) => v.vote === 'reject').length;
  const totalVotes = votes.length;
  const pendingVotes = totalCommittee - totalVotes;
  const isPassed = totalVotes > 0 && approveVotes > totalVotes / 2;
  const isComplete = totalVotes >= totalCommittee;

  const approvePercentage = totalVotes > 0 ? (approveVotes / totalVotes) * 100 : 0;
  const rejectPercentage = totalVotes > 0 ? (rejectVotes / totalVotes) * 100 : 0;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-green-50 rounded-lg p-4 text-center">
          <ThumbsUp className="w-6 h-6 text-green-600 mx-auto" />
          <p className="text-2xl font-bold text-green-600 mt-2">{approveVotes}</p>
          <p className="text-sm text-green-700">เห็นชอบ</p>
        </div>
        <div className="bg-red-50 rounded-lg p-4 text-center">
          <ThumbsDown className="w-6 h-6 text-red-600 mx-auto" />
          <p className="text-2xl font-bold text-red-600 mt-2">{rejectVotes}</p>
          <p className="text-sm text-red-700">ไม่เห็นชอบ</p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4 text-center">
          <User className="w-6 h-6 text-gray-600 mx-auto" />
          <p className="text-2xl font-bold text-gray-600 mt-2">{pendingVotes}</p>
          <p className="text-sm text-gray-700">ยังไม่โหวต</p>
        </div>
      </div>

      {/* Progress Bar */}
      <div>
        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-600">ความคืบหน้าการโหวต</span>
          <span className="font-medium">{totalVotes}/{totalCommittee} คน</span>
        </div>
        <div className="h-3 bg-gray-200 rounded-full overflow-hidden flex">
          <div
            className="bg-green-500 transition-all duration-300"
            style={{ width: `${(approveVotes / totalCommittee) * 100}%` }}
          />
          <div
            className="bg-red-500 transition-all duration-300"
            style={{ width: `${(rejectVotes / totalCommittee) * 100}%` }}
          />
        </div>
      </div>

      {/* Result */}
      {isComplete && (
        <div
          className={`p-4 rounded-lg ${
            isPassed ? 'bg-green-100 border border-green-200' : 'bg-red-100 border border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {isPassed ? (
              <>
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="font-medium text-green-700">ผ่านการพิจารณา</span>
              </>
            ) : (
              <>
                <XCircle className="w-5 h-5 text-red-600" />
                <span className="font-medium text-red-700">ไม่ผ่านการพิจารณา</span>
              </>
            )}
          </div>
          <p className="text-sm mt-1 text-gray-600">
            คะแนนเห็นชอบ {approvePercentage.toFixed(1)}% ({approveVotes}/{totalVotes})
          </p>
        </div>
      )}

      {/* Vote Details */}
      {showDetails && votes.length > 0 && (
        <div className="border-t border-gray-200 pt-4">
          <h4 className="font-medium text-gray-900 mb-3">รายละเอียดการโหวต</h4>
          <div className="space-y-2">
            {votes.map((vote) => (
              <div
                key={vote.id}
                className="flex items-start justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      vote.vote === 'approve' ? 'bg-green-100' : 'bg-red-100'
                    }`}
                  >
                    {vote.vote === 'approve' ? (
                      <ThumbsUp className="w-4 h-4 text-green-600" />
                    ) : (
                      <ThumbsDown className="w-4 h-4 text-red-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-sm">
                      {vote.committee?.firstName} {vote.committee?.lastName}
                    </p>
                    {vote.comment && (
                      <p className="text-xs text-gray-500 mt-1">"{vote.comment}"</p>
                    )}
                  </div>
                </div>
                <Badge variant={vote.vote === 'approve' ? 'success' : 'danger'}>
                  {vote.vote === 'approve' ? 'เห็นชอบ' : 'ไม่เห็นชอบ'}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
