import { Test, TestingModule } from '@nestjs/testing';
import { RevocationService } from './revocation.service';

describe('RevocationService', () => {
  let service: RevocationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RevocationService],
    }).compile();

    service = module.get<RevocationService>(RevocationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
