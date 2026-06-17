import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity()
export class DownloadLink {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  token: string;

  @Column()
  filePath: string;

  @Column()
  fileName: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'datetime', nullable: true })
  expiresAt: Date;

  @Column({ default: false })
  used: boolean;

  @Column({ type: 'datetime', nullable: true })
  usedAt: Date;

  @Column({ nullable: true })
  ip: string;
}
